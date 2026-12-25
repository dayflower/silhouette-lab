import {groupsForRobot,robotType} from '../engine/robot.js'
import {groupsForBeast} from '../engine/beast.js'
import {bladeGroups} from '../engine/blade.js'
import {spiritGroups} from '../engine/spirit.js'

// Categories selected by type rather than gender and age.
export const categories={
  robot:{
    subject:'Robot',typeLabel:'Role',defaultType:'worker',
    types:{worker:'Worker',combat:'Combat',scout:'Scout'},
    tabs:[['robot','Compare roles'],['armor','Compare armor']],
    levels:['Light','Standard','Heavy'],levelKeys:['plating','shoulders'],
    normalize:robotType,
    groupsFor:groupsForRobot,
    rolls:{Head:'head',Visor:'visor',Sensors:'sensors',Armor:'armor'},
    fields:{
      Head:{width:'Head width',height:'Head height',slope:'Forehead slope',rounding:'Corner rounding',jaw:'Jaw projection'},
      Visor:{reach:'Projection',thickness:'Thickness',tilt:'Tip droop'},
      Sensors:{antenna:'Antenna length',angle:'Backward sweep',spacing:'Fin spacing',pack:'Rear unit width'},
      Armor:{neckLength:'Neck length',neck:'Neck width',shoulders:'Shoulder width',plating:'Shoulder armor height'}
    },
    typeLabels:{worker:{rounding:'Head roundness',antenna:'Handle height',angle:'Handle position',spacing:'Handle width'}},
    typeTitles:{worker:{Sensors:'Sensors & handle',Armor:'Neck & armor'}}
  },
  beast:{
    subject:'Beast',typeLabel:'Species',defaultType:'wolf',
    types:{wolf:'Wolf',raptor:'Raptor',dragon:'Dragon',feline:'Feline',worm:'Worm',whale:'Whale'},
    tabs:[['beast','Compare species'],['mane','Compare coats']],
    levels:['Sparse','Standard','Full'],levelKeys:['volume'],
    normalize:type=>type??'wolf',
    groupsFor:groupsForBeast,
    rolls:{Head:'head',Muzzle:'muzzle','Ears & horns':'crest',Coat:'mane',Build:'frame'},
    fields:{
      Head:{size:'Head size',brow:'Brow ridge',jaw:'Jaw thickness',pitch:'Head pitch'},
      Muzzle:{length:'Muzzle length',depth:'Muzzle depth',hook:'Nose droop',mouth:'Mouth opening'},
      'Ears & horns':{crestForm:'Ear form',crestLength:'Ear length',angle:'Backward tilt',curve:'Curvature'},
      Coat:{coat:'Coat form',volume:'Fur volume',spike:'Tuft sharpness',flow:'Fur sweep'},
      Build:{neck:'Neck width',chest:'Chest fullness',posture:'Head setback',poseForm:'Pose',girth:'Overall girth',extent:'Overall length',rings:'Segment count',pleats:'Throat groove count',fluke:'Fluke width / tail length',tail:'Tail height',headForm:'Head form',pleatForm:'Throat groove form',flukeForm:'Fluke form',finForm:'Back form'}
    },
    typeLabels:{
      raptor:{crestForm:'Crest form',coat:'Plumage form',mouth:'Beak opening',length:'Beak length',depth:'Beak depth',hook:'Beak hook',crestLength:'Crest length',volume:'Plumage volume',spike:'Feather sharpness',flow:'Feather sweep'},
      dragon:{crestForm:'Horn form',coat:'Back form',hook:'Upper fang length',crestLength:'Horn length',volume:'Spine size',spike:'Spine sharpness',flow:'Spine sweep'},
      feline:{hook:'Fang length'},
      worm:{brow:'Upper lip projection',jaw:'Maw width',length:'Head reach',depth:'Lip thickness',hook:'Tooth length',crestForm:'Mouthpart form',crestLength:'Mouthpart length',angle:'Mouthpart spread',coat:'Skin form',volume:'Spike size',spike:'Spike sharpness',flow:'Spike sweep',neck:'Neck width',chest:'Base width',posture:'Trunk setback'},
      whale:{brow:'Crown height',jaw:'Throat pouch fullness',length:'Snout length',depth:'Upper jaw depth',crestForm:'Spout form',crestLength:'Spout height',angle:'Spout tilt',curve:'Spout spread',coat:'Mouth form',volume:'Baleen / tooth length',spike:'Baleen / tooth sharpness',flow:'Baleen / tooth tilt',neck:'Tail base width',chest:'Belly fullness',posture:'Back arch'}
    },
    // Names of the shapes selected by the low, middle and high thirds of a control.
    forms:{
      wolf:{crestForm:['Upright','Pinned','Large'],coat:['Short','Standard','Heavy']},
      raptor:{crestForm:['Crest','Ear tufts','Long plumes'],coat:['Sleek','Standard','Collar']},
      dragon:{crestForm:['Swept','Ram','Multiple'],coat:['Spines','Fin','Mane']},
      feline:{crestForm:['Round','Pointed','Flattened'],coat:['Short','Cheek ruff','Mane']},
      worm:{crestForm:['Mandibles','Feelers','Petal jaws'],coat:['Plates','Spines','Bristles'],poseForm:['Hooked','Winding','Upward']},
      whale:{crestForm:['None','Twin jets','Fountain','Fan'],coat:['None','Baleen','Teeth','Tusks'],headForm:['Flat','Blunt','Round'],pleatForm:['None','Long','Short'],flukeForm:['Forked','Broad fork','None'],finForm:['None','Dorsal fin','Knuckles'],poseForm:['Raised tail','Trailing tail','Rearing']}
    },
    typeTitles:{
      raptor:{Muzzle:'Beak','Ears & horns':'Crest',Coat:'Plumage'},
      dragon:{'Ears & horns':'Horns',Coat:'Dorsal spines'},
      feline:{Muzzle:'Muzzle & fangs','Ears & horns':'Ears'},
      worm:{Muzzle:'Mouth','Ears & horns':'Mouthparts',Coat:'Skin'},
      whale:{Muzzle:'Mouth','Ears & horns':'Spout',Coat:'Baleen & teeth'}
    }
  },
  blade:{
    subject:'Weapon',typeLabel:'Weapon type',defaultType:'sword',
    types:{sword:'Sword',saber:'Saber',axe:'Axe',scythe:'Scythe'},
    tabs:[['blade','Compare weapons'],['wear','Compare damage']],
    levels:['Intact','Chipped','Broken'],levelKeys:['damage'],
    normalize:type=>type??'sword',
    groupsFor:()=>bladeGroups,
    rolls:{Blade:'edge',Damage:'wear',Guard:'guard','Grip & pommel':'grip','Cloth & chain':'wrap',Pose:'pose'},
    fields:{
      Blade:{length:'Blade length',width:'Blade width',curve:'Blade bulge',point:'Point length'},
      Damage:{damage:'Damage form',depth:'Damage size'},
      Guard:{guardForm:'Guard form',span:'Guard size',sweep:'Guard sweep'},
      'Grip & pommel':{gripLength:'Grip length',thickness:'Grip thickness',pommelForm:'Pommel form',pommel:'Pommel size'},
      'Cloth & chain':{wrapForm:'Wrap form',trail:'Length',wave:'Flutter'},
      Pose:{tilt:'Tilt (−1 is upright)'}
    },
    typeLabels:{
      saber:{curve:'Blade curvature'},
      axe:{length:'Blade reach',curve:'Blade curvature',point:'Lower tip length',guardForm:'Back form',span:'Back size',sweep:'Back sweep'},
      scythe:{curve:'Blade curvature',point:'Tip thickness',guardForm:'Shaft top form',span:'Shaft top size',sweep:'Shaft top sweep'}
    },
    forms:Object.fromEntries(Object.entries({
      sword:['Bar','Wings','Ring'],saber:['Bar','Wings','Ring'],
      axe:['Hammer','Spike','Twin blade'],scythe:['Finial','Vane','Ring']
    }).map(([type,guardForm])=>[type,{guardForm,
      damage:['Intact','Chipped','Broken'],pommelForm:['Orb','Ring','Spike'],wrapForm:['None','Cloth','Chain']}])),
    typeTitles:{axe:{Guard:'Back'},scythe:{Guard:'Shaft top'}}
  },
  spirit:{
    subject:'Spirit',typeLabel:'Type',defaultType:'wisp',
    types:{wisp:'Wisp',gale:'Gale',halo:'Halo',frost:'Frost'},
    tabs:[['spirit','Compare types'],['fade','Compare fading']],
    levels:['Dense','Standard','Faint'],levelKeys:['fade'],
    normalize:type=>type??'wisp',
    groupsFor:()=>spiritGroups,
    rolls:{Core:'core',Flow:'flow',Drift:'drift',Motes:'motes',Fading:'fade'},
    fields:{
      Core:{size:'Core size',aspect:'Core flatness',eyes:'Eye form',gaze:'Eye opening'},
      Flow:{flowForm:'Flow form',strands:'Strand count',length:'Length',wave:'Waviness'},
      Drift:{lean:'Lean',spread:'Spread'},
      Motes:{moteForm:'Mote form',amount:'Mote count',scatter:'Scatter'},
      Fading:{fade:'Fade'}
    },
    typeLabels:{
      gale:{size:'Band thickness',aspect:'Band shape',length:'Wind size'},
      halo:{length:'Ring / ray size',spread:'Gap'},
      frost:{flowForm:'Ice form',strands:'Branch / ice count',length:'Branch / ice length',wave:'Branch angle / unevenness',spread:'Branch length / spread'}
    },
    forms:Object.fromEntries(Object.entries({
      wisp:['Rising','Surrounding','Trailing'],gale:['Spiral','Whirlwind','Streams'],
      halo:['Single ring','Double ring','Rays'],frost:['Snowflake','Crystals','Icicles']
    }).map(([type,flowForm])=>[type,{flowForm,eyes:['None','Single','Paired'],moteForm:['Orbs','Stars','Droplets']}])),
    typeTitles:{gale:{Core:'Band'},frost:{Flow:'Ice'}}
  }
}
