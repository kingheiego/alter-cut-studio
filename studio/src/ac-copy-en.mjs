// 原生組件英文預設文字（2026-12-13）。介面語言非中文時、或者烘焙英文預覽時用。
export const AC_COPY_EN = {
  
  'ac-chart-kpi-counter': { fields: { title: '30 days after launch', subtitle: '12 shorts in one series' }, rows: [['Views', '128,400'], ['Completion', '68%'], ['Saves', '9,320'], ['New followers', '+2,140']] },
  'ac-chart-donut-share': { fields: { title: 'Where viewers come from', subtitle: 'Last 7 days', centerLabel: 'Top source' }, rows: [['Reels feed', '46'], ['Explore', '24'], ['Profile', '18'], ['Shares', '12']] },
  
  'ac-chart-compare-bars': { fields: { title: 'Before vs after the new edit', subtitle: 'Same creator · avg of 10 videos', beforeLabel: 'Before', afterLabel: 'After', roiLabel: 'Overall lift' }, rows: [['Completion %', '32', '58'], ['Avg watch time (s)', '7.4', '12.9'], ['Shares', '140', '410']] },
  
  'ac-doc-versus': { fields: { title: 'Editing from scratch vs templates', leftTitle: 'From scratch', rightTitle: 'Templates', winner: 'right' }, rows: [['3 hours per video', '40 minutes per video'], ['Style drifts', 'Consistent series look'], ['Numbers by hand', 'Edit a value, it updates']] },
  
  'ac-doc-evidence': { fields: { title: 'Why add captions?', summary: 'Captions are the cheapest way to keep viewers' }, rows: [['Most people watch on mute', 'Platform survey'], ['About 30% more finish the video', 'Internal A/B test'], ['Keywords become searchable', 'Search guide']] },
  'ac-ui-notify-stack': { fields: { timeLabel: 'now' }, rows: [['Instagram', 'Your Reel just passed 100K views'], ['Alter Cut', 'Export finished: episode 3'], ['Messages', 'Can you teach me how you edit this?'], ['Instagram', '128 people saved your post']] },
  'ac-ui-chat-thread': { fields: { title: 'Alter Cut assistant' }, rows: [['You', 'How do I make the first 3 seconds stronger?'], ['AI', 'Lead with the result. Put a face and big text in the first frame.'], ['You', 'Give me an example?'], ['AI', '"I edited a whole week of videos in 40 minutes."']] },
  
  'ac-story-chapter-card': { fields: { title: 'In this episode', current: '3', highlight: 'Tested' }, rows: [['The question', 'Why does nobody finish your video?'], ['Three fixes', 'Results within a month'], ['Tested: how big is the difference?', 'Same clip, two edits'], ['Wrap-up', '']] },
  'ac-story-hook-reveal': { fields: {}, rows: [['Problem', '1,000 random ways to edit'], ['Twist', '90% of the steps repeat'], ['Result', '10 templates are enough']] },
  
  
  
  
  
  'ac-chart-stat-pop': { fields: { kicker: 'Market report', value: '40%', delta: '+12% vs last year', grid: 'on' }, rows: [['Four in ten creators already edit with AI.', 'highlight']] },
  
  
  
  
  
  
};
export const acCopyEn = (id) => AC_COPY_EN[String(id).split('--')[0]] || null;
