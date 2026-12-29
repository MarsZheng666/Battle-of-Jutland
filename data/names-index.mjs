// Chinese search aliases. The ship records retain the commanders' original names.
const surname={
 Jerram:'杰拉姆 杰勒姆',Leveson:'莱韦森',Jellicoe:'杰利科 杰里科 约翰杰利科',Duff:'达夫',Sturdee:'斯特迪 斯特迪爵士',
 Gaunt:'冈特',Burney:'伯尼 伯内',Beatty:'贝蒂 戴维贝蒂 大卫贝蒂',Brock:'布罗克',Pakenham:'帕克纳姆 帕肯纳姆',Hood:'胡德 霍勒斯胡德',
 'Evan-Thomas':'埃文托马斯 伊文托马斯',Arbuthnot:'阿巴思诺特 阿布斯诺特',Heath:'希思','Alexander-Sinclair':'亚历山大辛克莱',
 Goodenough:'古迪纳夫 古德伊纳夫',Napier:'纳皮尔','Le Mesurier':'勒梅叙里耶',Roper:'罗珀',Wintour:'温图尔',Goldsmith:'戈德史密斯',
 Hawksley:'霍克斯利',Stirling:'斯特林',Farie:'法里',Behncke:'贝恩克',Nordmann:'诺德曼',Scheer:'舍尔 谢尔 赖因哈德舍尔',
 Schmidt:'施密特',Engelhardt:'恩格尔哈特',Mauve:'毛弗',Dalwigk:'达尔维希克',Hipper:'希佩尔 希帕 希伯 弗朗茨希佩尔',
 Boedicker:'博迪克',Reuter:'罗伊特',Michelsen:'米歇尔森',Heinrich:'海因里希',Albrecht:'阿尔布雷希特',Schuur:'舒尔',
 Hollmann:'霍尔曼',Heinecke:'海内克',Schultz:'舒尔茨',Koch:'科赫',Goehle:'格勒'
}
const alias={ironduke:'铁公爵 旗舰',seydlitz:'塞德利茨 塞德利兹',lutzow:'吕佐夫 吕措 旗舰',derfflinger:'德弗林格 德夫林格 德弗林格尔',queenmary:'女王玛丽 玛丽皇后 玛丽王后',
 vondertann:'冯德坦恩 冯德坦',vanguard:'前卫',friedrichdergrosse:'腓特烈大帝 旗舰',broke:'布洛克',contest:'竞赛',lion:'雄狮 旗舰',konig:'柯尼希 国王',engadine:'恩加丁 恩加迪纳'}
export const namesFor=s=>[alias[s.id]||'',...Object.entries(surname).filter(([k])=>s.formation.command.toLowerCase().includes(k.toLowerCase())).map(([,v])=>v)].join(' ')