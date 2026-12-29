// Make the host-specific stdio settings explicit. No implicit global config edits.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
const root=path.dirname(fileURLToPath(import.meta.url))
const home=os.homedir()
const clients={codex:'.agents/skills',claude:'.claude/skills',gemini:'.gemini/skills',muse:'.agents/skills',agy:'.gemini/antigravity/skills'}
const [client,apply,...extra]=process.argv.slice(2)
if(!Object.hasOwn(clients,client)||extra.length||apply&&apply!=='--link-skills')throw Error('node connect.mjs codex|claude|gemini|muse|agy [--link-skills]')
const server=path.join(root,'studio/mcp-server.mjs')
fs.accessSync(server)
const links=['altercut','alter-creator'].map(name=>{
 const src=path.join(root,'skills',name),dest=path.join(home,clients[client],name)
 fs.accessSync(path.join(src,'SKILL.md'))
 let state='missing'
 if(fs.lstatSync(dest,{throwIfNoEntry:false}))state=fs.realpathSync(dest)===fs.realpathSync(src)?'linked':'conflict'
 return {src,dest,state}
})
const args={codex:['altercut','--'],claude:['--scope','user','altercut','--'],gemini:['-s','user','altercut'],muse:['altercut','--user','--'],agy:['altercut','--']}[client]
if(apply){
 if(links.some(l=>l.state==='conflict'))throw Error('Existing skill belongs to another installation; review it first.')
 const made=[]
 try{
  for(const l of links.filter(l=>l.state==='missing')){
   fs.mkdirSync(path.dirname(l.dest),{recursive:true})
   fs.symlinkSync(l.src,l.dest,process.platform==='win32'?'junction':'dir')
   made.push(l);l.state='linked'
  }
 }catch(e){
  for(const l of made)if(fs.lstatSync(l.dest).isSymbolicLink()&&fs.realpathSync(l.dest)===fs.realpathSync(l.src))fs.unlinkSync(l.dest)
  throw e
 }
}
console.log(JSON.stringify({client,links,stdio:{command:process.execPath,args:[server]},registerIfAbsent:[client,'mcp','add',...args,process.execPath,server],registeredByThisScript:false},null,2))
