// Person cutout occlusion & multi-frame sheet bindings for A001..A065
export const depth = [
  'A001', 'A015', 'A018', 'A020', 'A025', 'A029', 'A032', 'A033', 'A041',
  'A051', 'A055', 'A064',
];
export const sheets = [
  'A006', 'A008', 'A013', 'A015', 'A022', 'A024', 'A027', 'A030', 'A031',
  'A032', 'A034', 'A035', 'A039', 'A041', 'A042', 'A043',
  'A052', 'A058', 'A063',
];
export const kindsFor = (id) => [
  ...(depth.includes(id) ? ['person'] : []),
  ...(sheets.includes(id) ? ['sheet'] : []),
];
