import {groupsForRobot,robotType} from './engine/robot.js'
import {beastGroups} from './engine/beast.js'

// Categories selected by type rather than gender and age.
export const categories={
  robot:{
    subject:'機体',typeLabel:'用途',defaultType:'worker',
    types:{worker:'作業型',combat:'戦闘型',scout:'偵察型'},
    tabs:[['robot','用途比較'],['armor','装甲比較']],
    levels:['軽装','標準','重装'],levelKeys:['plating','shoulders'],
    normalize:robotType,
    groupsFor:groupsForRobot,
    rolls:{頭部:'head',バイザー:'visor',センサー:'sensors',装甲:'armor'},
    fields:{
      '頭部':{width:'頭部の幅',height:'頭部の高さ',slope:'額の傾斜',rounding:'角の丸み',jaw:'顎の突出量'},
      'バイザー':{reach:'突出量',thickness:'厚さ',tilt:'先端の下がり'},
      'センサー':{antenna:'アンテナの長さ',angle:'後方への張り出し',spacing:'フィンの間隔',pack:'後部ユニットの幅'},
      '装甲':{neckLength:'首の長さ',neck:'首の太さ',shoulders:'肩幅',plating:'肩装甲の高さ'}
    },
    typeLabels:{worker:{rounding:'頭部の丸み',antenna:'持ち手の高さ',angle:'持ち手の位置',spacing:'持ち手の幅'}},
    typeTitles:{worker:{センサー:'センサー・持ち手',装甲:'首・装甲'}}
  },
  beast:{
    subject:'個体',typeLabel:'種族',defaultType:'wolf',
    types:{wolf:'狼',raptor:'猛禽',dragon:'竜',feline:'猫科'},
    tabs:[['beast','種族比較'],['mane','毛並み比較']],
    levels:['控えめ','標準','豊か'],levelKeys:['volume'],
    normalize:type=>type??'wolf',
    groupsFor:()=>beastGroups,
    rolls:{頭部:'head',口元:'muzzle','耳・角':'crest',毛並み:'mane',体格:'frame'},
    fields:{
      '頭部':{size:'頭部の大きさ',brow:'眉の隆起',jaw:'顎の厚さ',pitch:'頭の上げ下げ'},
      '口元':{length:'口吻の長さ',depth:'口吻の厚さ',hook:'鼻先の下がり',mouth:'口の開き'},
      '耳・角':{crestForm:'耳の型',crestLength:'耳の長さ',angle:'後方への傾き',curve:'反り'},
      '毛並み':{coat:'毛並みの型',volume:'毛量',spike:'毛束の鋭さ',flow:'毛の寝かせ方'},
      '体格':{neck:'首の太さ',chest:'胸の張り',posture:'頭部の後傾'}
    },
    typeLabels:{
      raptor:{crestForm:'冠羽の型',coat:'羽毛の型',mouth:'嘴の開き',length:'嘴の長さ',depth:'嘴の厚さ',hook:'嘴の曲がり',crestLength:'冠羽の長さ',volume:'羽毛の量',spike:'羽先の鋭さ',flow:'羽の寝かせ方'},
      dragon:{crestForm:'角の型',coat:'背の型',hook:'上顎の牙の長さ',crestLength:'角の長さ',volume:'背棘の大きさ',spike:'背棘の鋭さ',flow:'背棘の寝かせ方'},
      feline:{hook:'牙の長さ'}
    },
    // Names of the shapes selected by the low, middle and high thirds of a control.
    forms:{
      wolf:{crestForm:['立ち耳','伏せ耳','大耳'],coat:['短毛','標準','豊かな毛']},
      raptor:{crestForm:['冠羽','角羽','長い飾り羽'],coat:['滑らか','標準','襟巻き']},
      dragon:{crestForm:['後ろ角','巻き角','多角'],coat:['棘','背びれ','たてがみ']},
      feline:{crestForm:['丸耳','尖り耳','伏せ耳'],coat:['短毛','頬毛','たてがみ']}
    },
    typeTitles:{
      raptor:{口元:'嘴','耳・角':'冠羽',毛並み:'羽毛'},
      dragon:{'耳・角':'角',毛並み:'背棘'},
      feline:{口元:'口元・牙','耳・角':'耳'}
    }
  }
}
