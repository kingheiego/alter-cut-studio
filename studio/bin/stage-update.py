"""Stage a verified tool-only overlay beside an existing installation. Never switches a live process."""
import argparse, hashlib, json, os, re, shutil, stat, tempfile, zipfile
from pathlib import Path

def digest(b): return hashlib.sha256(b).hexdigest()
def allowed(s):
    if re.fullmatch(r'public/type/(?:LICENSES\.txt|pop\.woff2|(?:luoyan|JasonHandwriting[34]|huninn|caveat|pacifico|rubikbubbles|fugazone)\.ttf)',s):return True
    return bool(re.fullmatch(r'(?:src/(?:ui/|timeline/|palettes/)?[\w.-]+\.(?:jsx|mjs|json)|(?:bin|scripts)/[\w.-]+\.(?:mjs|py)|skills/altercut/(?:SKILL\.md|references/[\w.-]+\.md)|public/(?:editor\.js|studio\.css|index\.html|mark\.svg|catalog\.json)|desktop/Launch|package(?:-lock)?\.json|(?:server|mcp-server|derived)\.mjs|README\.md)',s))
def package_version(root):
    p=json.loads((root/'package.json').read_text()); assert p['name']=='alter-cut-studio'; return p['version']
def stage(root,archive,sha):
    root=Path(root).resolve(strict=True); data=Path(archive).read_bytes()
    if not re.fullmatch('[0-9a-f]{64}',sha) or digest(data)!=sha: raise ValueError('工具包雜湊不符')
    with zipfile.ZipFile(archive) as z:
        names=z.namelist()
        if len(names)!=len(set(names)) or sum(i.file_size for i in z.infolist())>32*1024**2: raise ValueError('不合規工具包')
        m=json.loads(z.read('manifest.json')); v=m['version']; base=package_version(root)
        if not re.fullmatch(r'\d{1,4}\.\d{1,4}\.\d{1,4}',v) or base!=m['from'] or tuple(map(int,v.split('.')))<=tuple(map(int,base.split('.'))): raise ValueError('不相容的來源版本')
        entries=m['files']
        # Some previous tool-only releases inherited the entire public directory.
        # Accept only the exact public folder of an older sibling release of this tool.
        # Materialize a new directory in staging; never write through the inherited link.
        public=root/'public'
        if public.is_symlink():
            owner=public.resolve(strict=True).parent
            prior=re.fullmatch(r'Studio-(?:release-|v)(\d{1,4}\.\d{1,4}\.\d{1,4})',owner.name)
            if not (owner.parent==root.parent and prior and (owner/'public')==public.resolve() and package_version(owner)==prior[1] and tuple(map(int,prior[1].split('.')))<tuple(map(int,base.split('.')))):
                raise ValueError('未能核實舊版本的介面目錄')
        if set(names)!={'manifest.json',*entries} or 'package.json' not in entries:raise ValueError('清單不符')
        for name,old in entries.items():
            if not allowed(name):raise ValueError('非工具路徑')
            f=root/name
            if (digest(f.read_bytes()) if f.exists() else None)!=old:raise ValueError('本機工具檔與升級基準不同：'+name)
        dst=root.parent/('Studio-release-'+v)
        if dst.exists() or dst.is_symlink():raise FileExistsError(dst)
        tmp=Path(tempfile.mkdtemp(prefix='.studio-stage-',dir=root.parent))
        try:
            def inherit(folder):
                for f in folder.iterdir():
                    rel=f.relative_to(root); s=rel.as_posix()
                    if len(rel.parts)==1 and f.name not in {'src','scripts','bin','desktop','skills','public','server.mjs','mcp-server.mjs','derived.mjs','prepare.mjs','package.json','package-lock.json','node_modules','private-previews','local-data','install.sh','README.md'}:continue
                    if s in entries:continue
                    code_tree=rel.parts[0] in {'src','bin','scripts','skills','desktop'}
                    if s=='public' or any(k.startswith(s+'/') for k in entries) or (code_tree and f.is_dir() and not f.is_symlink()):
                        if f.is_symlink() and s!='public':raise ValueError('拒絕在連結內套用更新：'+s)
                        (tmp/rel).mkdir();inherit(f)
                    elif f.is_file() and (code_tree or len(rel.parts)==1):shutil.copy2(f,tmp/rel)
                    else:(tmp/rel).symlink_to(f.resolve(),target_is_directory=f.is_dir())
            inherit(root)
            # Keep a local workspace's validated port without distributing a
            # machine-specific preference or following an external symlink.
            pref = root/'studio-port'
            if not pref.is_symlink() and pref.is_file() and pref.stat().st_size<=8:
                if re.fullmatch(rb'[1-5][0-9]{4}',pref.read_bytes().strip()):
                    shutil.copyfile(pref,tmp/'studio-port')
            for name in entries:
                p=tmp/name;p.parent.mkdir(exist_ok=True,parents=True)
                with p.open('xb') as out:out.write(z.read(name))
                if name.startswith('bin/') or name=='desktop/Launch':p.chmod(0o755)
            if not (tmp/'local-data').is_symlink() and not (tmp/'local-data').exists(): (tmp/'local-data').symlink_to(root/'local-data',target_is_directory=True)
            if package_version(tmp)!=v:raise ValueError('版本不符')
            if dst.exists() or dst.is_symlink():raise FileExistsError(dst)
            os.rename(tmp,dst);return dst
        except BaseException:
            # Disposable candidate, owned entirely by this function. Never follow inherited links.
            shutil.rmtree(tmp);raise
if __name__=='__main__':
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--installed',required=True);a.add_argument('--archive',required=True);a.add_argument('--sha256',required=True);opts=a.parse_args()
    print(stage(opts.installed,opts.archive,opts.sha256))
