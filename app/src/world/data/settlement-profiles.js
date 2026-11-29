// Candidate bounds follow the Living World plan. Protected terrain is never relaxed.
export const PROFILES=[
 {id:'central',bounds:[-47,29,-43,0],target:3,style:'timber',facilities:['town-hall','school','bakery','workshop','clinic','market']},
 {id:'port',bounds:[28,78,-43,12],target:3,style:'brick',facilities:['warehouse','shipwright','inn','market','workshop']},
 {id:'west',bounds:[-135,-47,-46,5],target:3,style:'timber',facilities:['sawmill','workshop','inn','warehouse']},
 {id:'north',bounds:[-57,30,-89,-39],target:2,style:'stone',facilities:['station','inn','warehouse','school']},
 {id:'south',bounds:[-30,34,-6,28],target:3,style:'farm',facilities:['mill','barn','bakery','market']},
 {id:'pilgrim',bounds:[25,68,-85,-28],target:2,style:'stone',facilities:['chapel','inn','well-house','market']},
 {id:'desert-gate',bounds:[65,110,-44,-11],target:2,style:'sand',facilities:['caravanserai','well-house','workshop','market']},
 {id:'southeast',bounds:[73,115,3,40],target:2,style:'brick',facilities:['fish-market','warehouse','shipwright','inn']},
];
