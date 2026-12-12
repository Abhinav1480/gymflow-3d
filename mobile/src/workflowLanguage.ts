import type { Language } from './language';
export type TranslationPair=readonly [string,string];

// Display vocabulary only. The app keeps canonical English identifiers in the journal.
const terms = `
Focus|पास से देखें|దగ్గరగా చూడండి
Zoom in|बड़ा करें|పెద్దదిగా చూడండి
Zoom out|छोटा करें|చిన్నదిగా చూడండి
Primary|मुख्य|ప్రధాన
Secondary|सहायक|సహాయక
Show more|और दिखाएँ|మరిన్ని చూడండి
No matching exercises.|कोई मिलता-जुलता व्यायाम नहीं है।|సరిపోలే వ్యాయామాలు లేవు.
Pan|दृश्य खिसकाएँ|దృశ్యాన్ని జరపండి
Animation position|ऐनिमेशन की स्थिति|యానిమేషన్ స్థానం
Bodyweight squat|बिना वज़न स्क्वाट|శరీర బరువుతో స్క్వాట్
Resistance band curl|प्रतिरोध बैंड कर्ल|రెసిస్టెన్స్ బ్యాండ్ కర్ల్
Avoid bouncing at the bottom.|नीचे पहुँचकर झटके से वापस न उछलें।|కిందికి చేరినప్పుడు కుదుపుతో తిరిగి లేవవద్దు.
Avoid reaching behind your comfortable range.|बाँहें आरामदायक सीमा से अधिक पीछे न ले जाएँ।|సౌకర్యమైన పరిధి దాటి చేతులను వెనక్కి తీసుకెళ్లవద్దు.
Avoid swinging or pulling behind your neck.|शरीर न झुलाएँ और बार गर्दन के पीछे न खींचें।|శరీరాన్ని ఊపవద్దు. బార్‌ను మెడ వెనుకకు లాగవద్దు.
Avoid twisting your torso.|धड़ को घुमाने से बचें।|మొండాన్ని తిప్పవద్దు.
Avoid swinging the weight.|वज़न को झुलाकर न उठाएँ।|బరువును ఊపి ఎత్తవద్దు.
Avoid snapping the elbows straight.|कोहनियाँ झटके से सीधी न करें।|కుదుపుతో మోచేతులను చాపవద్దు.
Avoid arching the lower back.|कमर को पीछे ज़्यादा न मोड़ें।|నడుమును వెనక్కి అతిగా వంచవద్దు.
Avoid shrugging or leaning back.|कंधे न उचकाएँ और पीछे न झुकें।|భుజాలను పైకెత్తవద్దు, వెనక్కు వాలవద్దు.
Avoid letting knees buckle inward.|घुटनों को अंदर की ओर न गिरने दें।|మోకాళ్లు లోపలికి వాలనివ్వవద్దు.
Avoid lifting the hips to move the pad.|पैड हिलाने के लिए कूल्हे न उठाएँ।|ప్యాడ్ కదపడానికి తుంటిని ఎత్తవద్దు.
Avoid bouncing.|उछलने से बचें।|ఎగరడం మానండి.
Avoid rounding or overextending your back.|पीठ को गोल करने या बहुत पीछे झुकाने से बचें।|వీపును గుండ్రంగా లేదా అతిగా వెనక్కి వంచవద్దు.
Avoid holding your breath.|साँस न रोकें।|ఊపిరి బిగపట్టవద్దు.
Avoid bending sideways.|बग़ल में न झुकें।|పక్కకు వంగవద్దు.
Avoid rushing on uneven ground.|ऊबड़-खाबड़ ज़मीन पर जल्दी न करें।|ఎగుడుదిగుడు నేలపై తొందరపడవద్దు.
Avoid forcing a stretch.|ज़बरदस्ती खिंचाव न दें।|సాగదీతను బలవంతంగా చేయవద్దు.
Horizontal press|सामने धकेलना|ఎదురుగా నెట్టడం
Chest fly|चेस्ट फ्लाई|చెస్ట్ ఫ్లై
Vertical pull|ऊपर से खींचना|పై నుంచి లాగడం
Row|रो|రో
Elbow flexion|कोहनी मोड़ना|మోచేయి వంచడం
Elbow extension|कोहनी सीधी करना|మోచేయి చాపడం
Overhead press|सिर के ऊपर धकेलना|తలపైకి నెట్టడం
Shoulder raise|बाँह उठाना|చేయి ఎత్తడం
Knee dominant|घुटना-केंद्रित गति|మోకాలి ఆధారిత కదలిక
Knee flexion|घुटना मोड़ना|మోకాలు వంచడం
Ankle extension|पंजों पर उठना|పాదాల ముందుభాగంపై లేవడం
Hip hinge|कूल्हों से झुकना|తుంటి నుంచి వంగడం
Trunk stability|धड़ की स्थिरता|మొండం స్థిరత్వం
Aerobic|एरोबिक|ఏరోబిక్
Pec deck|पेक डेक मशीन|పెక్ డెక్ మెషిన్
Chest press machine|चेस्ट प्रेस मशीन|చెస్ట్ ప్రెస్ మెషిన్
Row machine|रो मशीन|రో మెషిన్
Preacher bench|प्रीचर बेंच|ప్రీచర్ బెంచ్
Leg press machine|लेग प्रेस मशीन|లెగ్ ప్రెస్ మెషిన్
Leg extension machine|लेग एक्सटेंशन मशीन|లెగ్ ఎక్స్‌టెన్షన్ మెషిన్
Leg curl machine|लेग कर्ल मशीन|లెగ్ కర్ల్ మెషిన్
Step|स्टेप|మెట్టు
Copy|कॉपी करें|కాపీ చేయండి
Move|स्थान बदलें|మార్చండి
Replace this plan?|यह योजना बदलें?|ఈ ప్రణాళిక మార్చాలా?
Keep this day open for recovery or build a routine.|इस दिन आराम करें या अपनी दिनचर्या बनाएँ।|ఈ రోజును విశ్రాంతికి ఉంచండి లేదా సాధన ప్రణాళిక రూపొందించండి.
Exercise|व्यायाम|వ్యాయామం
Of|में से|లో
Edit set|सेट बदलें|సెట్ సవరించండి
Workout set|सेट|సెట్
Add to planner|योजना में जोड़ें|ప్రణాళికలో చేర్చండి
The 3D viewer could not start.|3D दृश्य शुरू नहीं हो सका।|3D వీక్షణ ప్రారంభం కాలేదు.
3D rendering is unavailable on this device.|इस डिवाइस पर 3D दृश्य उपलब्ध नहीं है।|ఈ పరికరంలో 3D వీక్షణ అందుబాటులో లేదు.
Graphics interrupted. Reload the viewer to continue.|3D दृश्य रुक गया। जारी रखने के लिए उसे फिर खोलें।|3D దృశ్యం ఆగింది. కొనసాగించడానికి మళ్లీ తెరవండి.
Minutes per day · tap a point to inspect|प्रतिदिन मिनट · विवरण के लिए बिंदु छुएँ|రోజుకు నిమిషాలు · వివరాలకు బిందువును తాకండి
Log a set to see its muscle group here.|मांसपेशी समूह देखने के लिए एक सेट दर्ज करें।|కండరాల సమూహం చూడటానికి ఒక సెట్ నమోదు చేయండి.
Chest|छाती|ఛాతీ
Biceps|बाइसेप्स|బైసెప్స్
Triceps|ट्राइसेप्स|ట్రైసెప్స్
Shoulders|कंधे|భుజాలు
Upper back|ऊपरी पीठ|వీపు పైభాగం
Lower back|निचली पीठ|వీపు కింది భాగం
Core|धड़ की मांसपेशियाँ|మధ్య శరీర కండరాలు
Glutes|नितंब की मांसपेशियाँ|పిరుదుల కండరాలు
Quadriceps|जाँघ का अगला भाग|తొడ ముందుభాగం
Hamstrings|जाँघ का पिछला भाग|తొడ వెనుకభాగం
Calves|पिंडलियाँ|పిక్కలు
Forearms|अग्रबाहु|ముంజేతులు
Cardio|कार्डियो|కార్డియో
Mobility|गतिशीलता|కదలిక సాధన
Dumbbells|डम्बल|డంబెల్స్
Barbell|बारबेल|బార్‌బెల్
Bench|बेंच|బెంచ్
Incline bench|ऊपर झुकी बेंच|పైకి వాలిన బెంచ్
Decline bench|नीचे झुकी बेंच|కిందికి వాలిన బెంచ్
Cable machine|केबल मशीन|కేబుల్ మెషిన్
Pull-up bar|पुल-अप बार|పుల్‌అప్ బార్
Resistance band|प्रतिरोध बैंड|రెసిస్టెన్స్ బ్యాండ్
Rack|रैक|ర్యాక్
Wall|दीवार|గోడ
Chair|कुर्सी|కుర్చీ
Kettlebell|केटलबेल|కెటిల్‌బెల్
Muscle map|मांसपेशी मानचित्र|కండరాల పటం
Muscle explorer|मांसपेशियाँ देखें|కండరాలను చూడండి
Demonstrations|व्यायाम प्रदर्शन|వ్యాయామ ప్రదర్శనలు
Anatomy atlas|शरीर रचना|శరీర నిర్మాణం
Movement studio|व्यायाम स्टूडियो|వ్యాయామ స్టూడియో
Movement guide|व्यायाम मार्गदर्शिका|వ్యాయామ మార్గదర్శి
A 3D demonstration is unavailable for this exercise.|इस व्यायाम का 3D प्रदर्शन उपलब्ध नहीं है।|ఈ వ్యాయామానికి 3D ప్రదర్శన అందుబాటులో లేదు.
Reload viewer|दृश्य फिर लोड करें|వీక్షణను మళ్లీ తెరవండి
Expand|पूरा स्क्रीन|పూర్తి తెర
Close|बंद करें|మూసివేయండి
Muscles|मांसपेशियाँ|కండరాలు
Front|सामने|ముందు
Side|बग़ल|పక్క
Rear|पीछे|వెనుక
Reset|मूल दृश्य|మొదటి దృశ్యం
Play|चलाएँ|ప్లే చేయండి
Replay|फिर चलाएँ|మళ్లీ చూడండి
Loop|दोहराएँ|పునరావృతం
Stand|खड़े हों|నిలబడండి
Lower|नीचे लाएँ|కిందికి దించండి
Extend|सीधा करें|చాపండి
Curl|मोड़ें|వంచండి
Raise|उठाएँ|పైకెత్తండి
Rise|ऊपर उठें|పైకి లేవండి
Press|धकेलें|నెట్టండి
Return|वापस आएँ|తిరిగి రండి
Set|तैयार हों|సిద్ధం కండి
Hinge|कूल्हों से झुकें|తుంటి నుంచి వంగండి
Bend|मोड़ें|వంచండి
Grip|पकड़ें|పట్టుకోండి
Hold|स्थिति बनाए रखें|స్థితిని కొనసాగించండి
Lift|उठाएँ|పైకెత్తండి
Drag to rotate · Pinch to zoom · Pan with two fingers|घुमाने के लिए खींचें · ज़ूम के लिए दो उँगलियाँ फैलाएँ · दृश्य खिसकाने के लिए दो उँगलियाँ चलाएँ|తిప్పడానికి లాగండి · జూమ్ కోసం రెండు వేళ్లను దూరం చేయండి · దృశ్యాన్ని జరపడానికి రెండు వేళ్లతో లాగండి
Tap a muscle on the model or choose a group below.|मॉडल पर मांसपेशी छुएँ या नीचे समूह चुनें।|నమూనాలో కండరాన్ని తాకండి లేదా కింద సమూహాన్ని ఎంచుకోండి.
No animated exercises in this group yet.|इस समूह के लिए अभी कोई ऐनिमेशन नहीं है।|ఈ సమూహంలో ఇంకా యానిమేషన్‌లు లేవు.
Movement index|व्यायाम सूची|వ్యాయామ సూచిక
Compare two movements|दो व्यायामों की तुलना|రెండు వ్యాయామాలను పోల్చండి
Exercise name|व्यायाम का नाम|వ్యాయామం పేరు
Equipment, separated by commas|उपकरणों के नाम अल्पविराम से अलग करें|పరికరాల పేర్ల మధ్య కామా పెట్టండి
Movement instructions|व्यायाम के निर्देश|వ్యాయామ సూచనలు
Save exercise|व्यायाम सहेजें|వ్యాయామాన్ని భద్రపరచండి
New exercise|नया व्यायाम|కొత్త వ్యాయామం
Cancel custom exercise|नया व्यायाम रद्द करें|కొత్త వ్యాయామాన్ని రద్దు చేయండి
+ Custom exercise|+ अपना व्यायाम|+ సొంత వ్యాయామం
Movement|करने का तरीका|చేసే విధానం
Working muscles|सक्रिय मांसपेशियाँ|పనిచేసే కండరాలు
Related exercises|संबंधित व्यायाम|సంబంధిత వ్యాయామాలు
Explore in 3D|3D में देखें|3Dలో చూడండి
Your workouts|आपके वर्कआउट|మీ వ్యాయామాలు
Training calendar|व्यायाम कैलेंडर|వ్యాయామ క్యాలెండర్
Weekly template|साप्ताहिक रूपरेखा|వారపు నమూనా
This date|इस तारीख के लिए|ఈ తేదీకి
Rename|नाम बदलें|పేరు మార్చండి
Workout name|वर्कआउट का नाम|సాధన పేరు
Save name|नाम सहेजें|పేరు భద్రపరచండి
↑ Earlier|↑ पहले|↑ ముందుకు
↓ Later|↓ बाद में|↓ వెనక్కి
+ Exercise|+ व्यायाम|+ వ్యాయామం
+ Add exercise|+ व्यायाम जोड़ें|+ వ్యాయామం చేర్చండి
Templates|टेम्पलेट|నమూనాలు
Move or copy|स्थान बदलें या कॉपी करें|మార్చండి లేదా కాపీ చేయండి
Drag to reorder|क्रम बदलने के लिए खींचें|క్రమం మార్చడానికి లాగండి
Planned sets|तय सेट|ప్రణాళికలోని సెట్లు
Planned amount|तय मात्रा|నిర్దేశించిన పరిమాణం
Apply|लागू करें|వర్తింపజేయండి
Start session|सत्र शुरू करें|సెషన్ ప్రారంభించండి
Resume session|सत्र जारी रखें|సెషన్ కొనసాగించండి
This date has a separate plan. Choose “This date” to see it.|इस तारीख की अलग योजना है। देखने के लिए “इस तारीख के लिए” चुनें।|ఈ తేదీకి ప్రత్యేక ప్రణాళిక ఉంది. చూడటానికి “ఈ తేదీకి” ఎంచుకోండి.
Send routine to another day|दिनचर्या दूसरे दिन रखें|ఈ సాధనను మరో రోజుకు మార్చండి
Choose a day in this calendar week.|इस सप्ताह का कोई दिन चुनें।|ఈ వారంలో ఒక రోజు ఎంచుకోండి.
★ Saved|★ सहेजा गया|★ భద్రపరిచారు
☆ Save exercise|☆ व्यायाम सहेजें|☆ వ్యాయామం భద్రపరచండి
‹ Back to library|‹ लाइब्रेरी पर लौटें|‹ లైబ్రరీకి తిరిగి వెళ్లండి
‹ Back to planner|‹ योजना पर लौटें|‹ ప్రణాళికకు తిరిగి వెళ్లండి
‹ Back to session|‹ सत्र पर लौटें|‹ సెషన్‌కు తిరిగి వెళ్లండి
‹ Planner|‹ योजना|‹ ప్రణాళిక
‹ Week|‹ पिछला सप्ताह|‹ గత వారం
Week ›|अगला सप्ताह ›|వచ్చే వారం ›
Full body|पूरा शरीर|మొత్తం శరీరం
Upper body|ऊपरी शरीर|శరీర పైభాగం
Lower body|निचला शरीर|శరీర కింది భాగం
Legs|पैर|కాళ్లు
Push|धकेलने के व्यायाम|నెట్టే వ్యాయామాలు
Pull|खींचने के व्यायाम|లాగే వ్యాయామాలు
Sun|रवि|ఆది
Mon|सोम|సోమ
Tue|मंगल|మంగళ
Wed|बुध|బుధ
Thu|गुरु|గురు
Fri|शुक्र|శుక్ర
Sat|शनि|శని
Voice cues on|आवाज़ के निर्देश चालू|మాటల సూచనలు ఆన్
Voice cues off|आवाज़ के निर्देश बंद|మాటల సూచనలు ఆఫ్
End session?|सत्र समाप्त करें?|సెషన్ ముగించాలా?
Keep session|सत्र जारी रखें|సెషన్ కొనసాగించండి
End session|सत्र समाप्त करें|సెషన్ ముగించండి
Your recorded sets and journal will be saved.|आपके दर्ज सेट और डायरी सहेजे जाएँगे।|మీ సెట్లు, డైరీ భద్రపరుస్తాం.
You have no recorded sets. This session will be discarded.|कोई सेट दर्ज नहीं है। यह सत्र हट जाएगा।|మీరు సెట్లు నమోదు చేయలేదు. ఈ సెషన్ తొలగిపోతుంది.
Recorded amount|दर्ज मात्रा|నమోదైన పరిమాణం
Recorded weight|दर्ज वज़न|నమోదైన బరువు
How did this session feel?|आज का सत्र कैसा लगा?|ఈ సెషన్ ఎలా అనిపించింది?
Review session|सत्र की समीक्षा|సెషన్ సమీక్ష
Session review|सत्र की समीक्षा|సెషన్ సమీక్ష
Ready when you are|तैयार होने पर आगे बढ़ें|సిద్ధమైనప్పుడు కొనసాగించండి
Off|बंद|ఆఫ్
Recorded movements|दर्ज व्यायाम|నమోదైన వ్యాయామాలు
All exercises|सभी व्यायाम|అన్ని వ్యాయామాలు
sets logged|सेट दर्ज|సెట్లు నమోదయ్యాయి
planned sets ×|तय सेट ×|ప్రణాళికలోని సెట్లు ×
logged|दर्ज|నమోదయ్యాయి
paused|रुका हुआ|పాజ్‌లో ఉంది
Up next|इसके बाद|తదుపరి
Previous session|पिछला सत्र|మునుపటి సెషన్
Sets by muscle group|मांसपेशी समूह के अनुसार सेट|కండరాల సమూహం వారీగా సెట్లు
Highest recorded load|सबसे अधिक दर्ज भार|నమోదైన అత్యధిక బరువు
No completed sessions for this selection.|इस चयन के लिए कोई सत्र पूरा नहीं हुआ है।|ఈ ఎంపికలో పూర్తయిన సెషన్లు లేవు.
Training insights|प्रशिक्षण के आँकड़े|సాధన వివరాలు
Sets|सेट|సెట్లు
exercises|व्यायाम|వ్యాయామాలు
sec|सेकंड|సెకన్లు
repetitions|दोहराव|పునరావృతాలు
Keep breathing comfortably.|सहजता से साँस लेते रहें।|సౌకర్యంగా శ్వాస తీసుకోండి.
Breathe comfortably throughout.|पूरे व्यायाम में सहजता से साँस लेते रहें।|వ్యాయామమంతా సౌకర్యంగా శ్వాస తీసుకోండి.
Breathe out through the effort and in as you return.|ज़ोर लगाते समय साँस छोड़ें और लौटते समय साँस लें।|బలం ఉపయోగించినప్పుడు ఊపిరి వదలండి, తిరిగి వచ్చేటప్పుడు పీల్చండి.
Stop if you feel pain or dizziness.|दर्द या चक्कर आने पर रुकें।|నొప్పిగా లేదా తల తిరిగినట్లు అనిపిస్తే ఆపండి.
Use a comfortable range. Stop if you feel pain or dizziness. Learn unfamiliar lifts with a qualified coach.|उतना ही हिलें जितना सहज लगे। दर्द या चक्कर आने पर रुकें। नया व्यायाम किसी योग्य प्रशिक्षक से सीखें।|మీకు సౌకర్యంగా ఉన్న మేరకే కదలండి. నొప్పి లేదా తలతిరుగుడు ఉంటే ఆపండి. కొత్త వ్యాయామాలను అర్హత కలిగిన కోచ్ వద్ద నేర్చుకోండి.
`;
export const workflowTerms:Record<string,TranslationPair> = Object.fromEntries(terms.trim().split('\n').map(line=>{const [key,hi,te]=line.split('|');return [key,[hi,te] as const]}));
export function localizedLocale(lang:Language){return lang==='English'?'en-IN':lang==='हिन्दी'?'hi-IN':'te-IN'}
