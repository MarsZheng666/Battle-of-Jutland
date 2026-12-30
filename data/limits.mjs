// Upper envelopes for damages used by the offline kinematic fit.
// Not engine logs. Interpolate an inferred deceleration over several minutes.
// Rows are start GMT, settled GMT, speed in knots, source key.
export const constraints={
 g41:[[69878,70155,23,'GE131']],
 g86:[[69900,70142,25,'GE131']],
 v48:[[68340,68417,17,'GE112']],
 v28:[[70032,70118,19,'GE132']],
 s51:[[70096,70222,19,'GE132']],
 seydlitz:[[106800,107460,10,'GE209'],[114400,116100,7,'GE209']],
 petard:[[88680,88750,28,'SG1']],
 contest:[[85270,85740,20,'D315']],
 s50:[[75540,75900,25,'GE150']],
 g40:[[99120,99198,26,'GE200'],[99680,100450,16,'GE200']]
}
