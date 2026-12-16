const videos=["rO_iEImwHyo","XPPfnSEATJA","aUX1ZDMrQW0","3VLTzIrnb5g","xiLT85G_GuU","b-XkWYS5f7Q","mwlp75MS6Rg","o7yFuIR9XVU","nfX7IFK9UNI","jklUSipBe28","hPA98_r-6e4","02Qci1-0Aao","dFzUjzfih7k","Nx0TzjgsI-0","5x2anx4fgXo","Hy5L3-QJETc","7rRWy7-Gokg","M0tN99QgPyU","IP4oeKh1Sd4","WDIpL0pjun0","p_jHv4PacvY","bcCpcDq5XUQ","xgusDooVfKU","DQv1IMQDbE4","v_c67Omje48","0tzBVqiDwSs"]
const moves=`Seated shoulder press|3|8–12|Brace against the backrest. Keep wrists over elbows and press without arching.
Lateral raise|3|12–18|Lead with soft elbows. Stop near shoulder height and lower slowly.
Incline reverse fly|3|12–18|Rest chest on a low incline. Sweep arms wide without shrugging.
Wrist curl|3|12–20|Support forearms on thighs, palms up. Curl through a comfortable range.
Shrug + grip hold|3|10–15|Keep arms long. Lift straight up, pause, then hold the weights at your sides for 15 seconds after the last rep.
Crunch|3|12–20|Exhale and bring ribs toward hips. Keep your neck relaxed.
Plank|2|25–45|Stack elbows under shoulders and squeeze glutes. Stop before hips sag.
Bulgarian split squat|3|8–12|Use a stable bench for the rear foot. Lower slowly over the front midfoot. Start unloaded.
Tempo goblet squat|4|8–12|Hold one weight at chest height. Lower for three seconds, pause, then stand through the whole foot.
Reverse lunge|2|8–12|Step back and bend both knees. Push through the front foot to return.
Standing calf raise|3|12–20|Start on flat ground. Rise onto your toes, pause and lower under control.
Lat pulldown|4|8–12|Secure thighs. Pull the bar toward upper chest, leading with elbows. Avoid swinging.
One-arm row|3|8–12|Support one hand and knee on bench. Pull toward your hip without twisting.
Chest-supported row|3|10–15|Lie face down on incline bench. Pull elbows back and lower fully.
Biceps curl|3|8–12|Keep elbows near ribs and palms up. Avoid rocking.
Hammer curl|2|10–15|Keep thumbs up and wrists straight. Lower slowly.
Reverse crunch|3|10–15|Curl pelvis toward ribs without swinging legs. Unroll gently.
Flat bench press|4|6–10|Plant feet and settle shoulder blades. Lower beside chest with wrists stacked over elbows.
Incline press|3|8–12|Use a low incline. Keep shoulders down and press above upper chest.
Push-up|2|8–15|Hold a straight line from shoulders to heels. Lower chest between hands.
Triceps pushdown|3|10–15|Use a high cable. Pin elbows at sides and straighten arms without leaning.
Overhead extension|2|10–15|Hold one dumbbell securely with both hands. Keep ribs down and bend only elbows.
Romanian deadlift|4|6–10|Begin standing. Soften knees, send hips back and keep bar close. Stop before your back rounds.
Glute bridge|3|10–15|Pad the bar over hips. Drive through heels and stop when hips align with shoulders and knees.
Dumbbell squat|3|10–15|Hold weights at sides. Keep heels planted and knees tracking toes.
Lying leg raise|3|8–15|Hold the bench and brace. Lower legs only as far as your lower back stays supported.`.split('\n').map(x=>x.split('|'))
const plans=[
['Shoulders','Forearms • Grip • Abs',[0,1,2,3,4,5,6],'Press & raise','Grip work','Core'],
['Legs A','Quads • Glutes • Calves',[8,7,9,10],'Squat strength','Single-leg work','Calves'],
['Back','Biceps • Abs',[11,12,13,14,15,16],'Pull','Curls','Core'],
['Chest','Triceps',[17,18,19,20,21],'Press','Bodyweight','Triceps'],
['Legs B','Hamstrings • Glutes • Abs',[22,23,24,10,25,6],'Hip hinge','Squat & calves','Core']]
