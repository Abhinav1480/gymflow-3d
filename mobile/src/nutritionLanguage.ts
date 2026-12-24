import type {TranslationPair} from './workflowLanguage';
const foods=`
Food mentor|भोजन साथी|ఆహార మార్గదర్శి
Amount unavailable|मात्रा की जानकारी उपलब्ध नहीं है|పరిమాణం వివరాలు అందుబాటులో లేవు
Use the weight on the packet or enter your own estimate. For half a packet, use half its weight. For a mixed dish, choose a matching recipe or add the ingredients separately.|पैकेट पर लिखा वज़न या अपना अनुमान दर्ज करें। आधे पैकेट के लिए आधा वज़न लिखें। मिले-जुले व्यंजन के लिए मिलती-जुलती रेसिपी चुनें या सामग्री अलग-अलग जोड़ें।|ప్యాకెట్‌పై ఉన్న బరువు లేదా మీ అంచనాను నమోదు చేయండి. సగం ప్యాకెట్ తింటే సగం బరువు నమోదు చేయండి. మిశ్రమ వంటకానికి సరిపోయే రెసిపీని ఎంచుకోండి లేదా పదార్థాలను విడిగా జోడించండి.
These estimates cover the portion you entered. A photo cannot measure the serving or identify every ingredient.|ये अनुमान आपकी दर्ज की गई मात्रा के लिए हैं। फ़ोटो से परोसी गई मात्रा या सभी सामग्री का पता नहीं चल सकता।|ఈ అంచనాలు మీరు నమోదు చేసిన పరిమాణానికి వర్తిస్తాయి. ఫొటోతో వడ్డించిన పరిమాణాన్ని కొలవడం లేదా ప్రతి పదార్థాన్ని గుర్తించడం సాధ్యం కాదు.
For a meal, try pairing this with rice or roti and a vegetable or fruit you enjoy.|भोजन में इसके साथ चावल या रोटी और अपनी पसंद की सब्ज़ी या फल ले सकते हैं।|భోజనంలో దీనితో పాటు అన్నం లేదా రొట్టె, మీకు ఇష్టమైన కూరగాయ లేదా పండు తీసుకోవచ్చు.
Try this alongside a protein food you enjoy, such as curd, tofu, eggs or dal.|इसके साथ अपनी पसंद का प्रोटीन वाला भोजन ले सकते हैं, जैसे दही, टोफू, अंडा या दाल।|దీనితో పాటు పెరుగు, టోఫు, గుడ్డు లేదా పప్పు వంటి మీకు ఇష్టమైన ప్రోటీన్ ఆహారం తీసుకోవచ్చు.
For a meal, you could add dal or beans for protein and fiber, or pair this with curd and fruit.|भोजन में प्रोटीन और फ़ाइबर के लिए दाल या बीन्स जोड़ सकते हैं या इसके साथ दही और फल ले सकते हैं।|భోజనంలో ప్రోటీన్, పీచు కోసం పప్పు లేదా చిక్కుళ్లు చేర్చవచ్చు. దీనితో పెరుగు, పండు కూడా తీసుకోవచ్చు.
Choose portions that fit your appetite. A snack can be just one food.|अपनी भूख के हिसाब से मात्रा चुनें। नाश्ते में सिर्फ़ एक चीज़ भी ले सकते हैं।|మీ ఆకలికి తగిన పరిమాణం ఎంచుకోండి. చిరుతిండిగా ఒక్క ఆహారం కూడా తీసుకోవచ్చు.
Identify this food|यह भोजन पहचानें|ఈ ఆహారాన్ని గుర్తించండి
Identifying…|पहचान रहे हैं…|గుర్తిస్తోంది…
Looking up…|खोज रहे हैं…|వెతుకుతోంది…
Save meal|भोजन सहेजें|భోజనం భద్రపరచండి
Log meal|भोजन दर्ज करें|భోజనం నమోదు చేయండి
A private on-device classifier suggests possible foods. Confirm the dish and enter its weight yourself.|आपके फ़ोन पर ही भोजन के संभावित नाम सुझाए जाते हैं। व्यंजन की पुष्टि करें और उसका वज़न लिखें।|మీ ఫోన్‌లోనే సరిపోలే ఆహారాలను సూచిస్తుంది. వంటకాన్ని నిర్ధారించి దాని బరువు నమోదు చేయండి.
Look up a package in Open Food Facts. Only the barcode is sent. Confirm its label before logging.|पैकेट की जानकारी Open Food Facts में खोजें। केवल बारकोड भेजा जाता है। दर्ज करने से पहले लेबल जाँचें।|ప్యాకెట్ వివరాలను Open Food Factsలో వెతకండి. బార్‌కోడ్ మాత్రమే పంపబడుతుంది. నమోదుకు ముందు లేబుల్ తనిఖీ చేయండి.
Camera permission is needed. You can also search for a food.|कैमरे की अनुमति चाहिए। आप भोजन का नाम भी खोज सकते हैं।|కెమెరా అనుమతి కావాలి. ఆహారం పేరుతో కూడా వెతకవచ్చు.
Enter a name and the protein value from the food label.|नाम और लेबल पर दी गई प्रोटीन की मात्रा लिखें।|ఆహారం పేరు, లేబుల్‌పై ఉన్న ప్రోటీన్ విలువ నమోదు చేయండి.
No matching food recognized. Search the catalog to continue.|भोजन की पहचान नहीं हुई। सूची में नाम खोजें।|సరిపోలే ఆహారం గుర్తించలేదు. జాబితాలో వెతకండి.
Egg, boiled|उबला अंडा|ఉడికించిన గుడ్డు
Milk, whole|फुल क्रीम दूध|పూర్తి కొవ్వు పాలు
Curd / plain yogurt|सादा दही|పెరుగు
Dal, boiled lentils|उबली मसूर दाल|ఉడికించిన ఎర్ర పప్పు
Chickpeas / chana, boiled|उबला चना|ఉడికించిన శనగలు
Rajma, boiled red kidney beans|उबला राजमा|ఉడికించిన రాజ్మా
Chicken breast, roasted|भुना चिकन ब्रेस्ट|కాల్చిన చికెన్ బ్రెస్ట్
Salmon, cooked|पकी सैल्मन मछली|వండిన సాల్మన్ చేప
Tofu, firm|सख़्त टोफ़ू|గట్టి టోఫూ
Soybeans, boiled|उबला सोयाबीन|ఉడికించిన సోయాబీన్స్
Rice, white, cooked|पके सफ़ेद चावल|వండిన తెల్ల అన్నం
Roti / chapati, plain|सादी रोटी / चपाती|రోటీ / చపాతీ
Rolled oats, dry|सूखे रोल्ड ओट्स|పొడి రోల్డ్ ఓట్స్
Banana|केला|అరటిపండు
Apple with skin|छिलके वाला सेब|తొక్కతో ఆపిల్
Almonds|बादाम|బాదం
Urad dal, dry|सूखी उड़द दाल|పొడి మినపప్పు
White rice, dry|कच्चे सफ़ेद चावल|తెల్ల బియ్యం
Canola oil|कैनोला तेल|కనోలా నూనె
Toor dal, boiled|उबली अरहर दाल|ఉడికించిన కందిపప్పు
Tomato|टमाटर|టమాటా
Paneer, Amul high protein|पनीर, अमूल हाई प्रोटीन|పనీర్, అమూల్ హై ప్రోటీన్
Idli, steamed rice and urad batter|इडली, चावल और उड़द की|ఇడ్లీ, బియ్యం మినపపప్పుతో
Dosa, rice and urad with oil|डोसा, चावल और उड़द का|దోసె, బియ్యం మినపపప్పుతో
Sambar, tomato and toor dal|सांभर, टमाटर और अरहर दाल|సాంబారు, టమాటా కందిపప్పుతో
Choose a food|खाद्य पदार्थ चुनें|ఆహారాన్ని ఎంచుకోండి
Food portion|भोजन की मात्रा|ఆహార పరిమాణం
Barcode lookup|बारकोड खोज|బార్‌కోడ్ వెతుకులాట
Identify a food|भोजन पहचानें|ఆహారాన్ని గుర్తించండి
Back to diary|डायरी पर लौटें|డైరీకి తిరిగి వెళ్లండి
Previous day|पिछला दिन|గత రోజు
Next day|अगला दिन|తదుపరి రోజు
Daily summary|दिन का सारांश|రోజువారీ సారాంశం
Estimated protein|अनुमानित प्रोटीन|అంచనా ప్రోటీన్
Food entries|भोजन प्रविष्टियाँ|ఆహార నమోదులు
Different foods bring different nutrients. Record portions that reflect what you ate.|अलग-अलग खाद्य पदार्थ अलग पोषक तत्व देते हैं। आपने जितना खाया, उतना दर्ज करें।|వేర్వేరు ఆహారాలు వేర్వేరు పోషకాలు అందిస్తాయి. మీరు తిన్న పరిమాణాన్ని నమోదు చేయండి.
Build recipe|रेसिपी बनाएँ|వంటకం రూపొందించండి
Edit portion|मात्रा बदलें|పరిమాణం మార్చండి
Your first entry|आपकी पहली प्रविष्टि|మీ మొదటి నమోదు
Choose a food or scan a package, then confirm your serving.|खाद्य पदार्थ चुनें या पैकेट स्कैन करें, फिर मात्रा की पुष्टि करें।|ఆహారాన్ని ఎంచుకోండి లేదా ప్యాకెట్ స్కాన్ చేసి పరిమాణాన్ని నిర్ధారించండి.
Nutrient estimates|पोषक तत्वों का अनुमान|పోషకాల అంచనా
Protein|प्रोटीन|ప్రోటీన్
Carbohydrate|कार्बोहाइड्रेट|కార్బోహైడ్రేట్లు
Fat|वसा|కొవ్వు
Fiber|रेशा|పీచు
Iron|आयरन|ఇనుము
Calcium|कैल्शियम|కాల్షియం
Vitamin C|विटामिन सी|విటమిన్ సి
Incomplete data|आँकड़े अधूरे हैं|సమాచారం అసంపూర్ణం
Unavailable|उपलब्ध नहीं|అందుబాటులో లేదు
Protein unknown|प्रोटीन की मात्रा अज्ञात|ప్రోటీన్ పరిమాణం తెలియదు
Identify from photo|फ़ोटो से पहचानें|ఫొటోతో గుర్తించండి
Search foods or recipes|भोजन या रेसिपी खोजें|ఆహారం లేదా వంటకం వెతకండి
Recently logged|हाल में दर्ज|ఇటీవల నమోదు చేసినవి
Food catalog|खाद्य सूची|ఆహార జాబితా
No matches. Try another name or create a custom food.|कोई मेल नहीं। दूसरा नाम खोजें या अपना खाद्य पदार्थ जोड़ें।|సరిపోలినవి లేవు. మరో పేరు వెతకండి లేదా సొంత ఆహారాన్ని చేర్చండి.
View nutrition source|पोषण जानकारी का स्रोत देखें|పోషక సమాచార మూలాన్ని చూడండి
Portion weight (g)|मात्रा का वज़न (ग्राम)|తినే పరిమాణం (గ్రా)
Portion in grams|मात्रा ग्राम में|పరిమాణం గ్రాముల్లో
Confirm food entry|भोजन दर्ज करें|ఆహార నమోదును నిర్ధారించండి
Food name|खाद्य पदार्थ का नाम|ఆహారం పేరు
Copy the values per 100 g from the label. Leave unavailable nutrients blank.|लेबल से प्रति 100 ग्राम के मान लिखें। जो जानकारी न हो उसे खाली छोड़ें।|లేబుల్‌పై 100 గ్రాములకు ఇచ్చిన విలువలు రాయండి. సమాచారం లేని పోషకాలను ఖాళీగా వదలండి.
Save custom food|अपना खाद्य पदार्थ सहेजें|సొంత ఆహారాన్ని భద్రపరచండి
Recipe name|रेसिपी का नाम|వంటకం పేరు
Add weighed ingredients, then enter the weight of the finished dish.|सामग्री का वज़न जोड़ें, फिर तैयार व्यंजन का वज़न लिखें।|పదార్థాల బరువులను చేర్చి తయారైన వంటకం బరువును నమోదు చేయండి.
Search ingredients|सामग्री खोजें|పదార్థాలను వెతకండి
Ingredient grams|सामग्री का वज़न ग्राम में|పదార్థం బరువు గ్రాముల్లో
Add ingredient|सामग्री जोड़ें|పదార్థం చేర్చండి
Ingredients|सामग्री|పదార్థాలు
Finished dish weight (g)|तैयार व्यंजन का वज़न (ग्राम)|తయారైన వంటకం బరువు (గ్రా)
Save recipe|रेसिपी सहेजें|వంటకాన్ని భద్రపరచండి
Meal name|भोजन का नाम|భోజనం పేరు
Save meal from this day|इस दिन का भोजन सहेजें|ఈ రోజు భోజనాన్ని భద్రపరచండి
Remove saved meal|सहेजा भोजन हटाएँ|భద్రపరిచిన భోజనం తొలగించండి
Open camera|कैमरा खोलें|కెమెరా తెరవండి
Or enter the barcode|या बारकोड लिखें|లేదా బార్‌కోడ్ నమోదు చేయండి
Possible matches|संभावित मेल|సరిపోలే ఆహారాలు
Search foods instead|भोजन खोजें|ఆహారాన్ని వెతకండి
Remove food?|भोजन हटाएँ?|ఆహారం తొలగించాలా?
Keep|रखें|ఉంచండి
Analyze photo|फ़ोटो जाँचें|ఫొటో పరిశీలించండి
Look up barcode|बारकोड खोजें|బార్‌కోడ్ వెతకండి
Daily check-in|दैनिक जाँच|రోజువారీ నమోదు
How do you feel?|आप कैसा महसूस कर रहे हैं?|మీకు ఎలా అనిపిస్తోంది?
Sleep (hours)|नींद (घंटे)|నిద్ర (గంటలు)
Hours slept|नींद के घंटे|నిద్రపోయిన గంటలు
Muscle soreness|मांसपेशियों में अकड़न|కండరాల నొప్పి
Recovery activity|आराम की गतिविधि|విశ్రాంతి చర్య
Low energy|कम ऊर्जा|శక్తి తక్కువ
Steady|सामान्य|నిలకడగా
Energized|ऊर्जावान|ఉత్సాహంగా
None|नहीं|లేదు
Mild|हल्की|స్వల్పం
Noticeable|स्पष्ट|స్పష్టంగా ఉంది
Rest|आराम|విశ్రాంతి
Gentle walk|हल्की सैर|నెమ్మదిగా నడక
Stretching|स्ट्रेचिंग|సాగదీత
Journal note|डायरी नोट|డైరీ గమనిక
Hydration|पानी का सेवन|నీరు తాగడం
Water recorded (ml)|दर्ज पानी (मिलीलीटर)|నమోదు చేసిన నీరు (మి.లీ.)
Water in millilitres|पानी मिलीलीटर में|నీరు మిల్లీలీటర్లలో
Save check-in|जानकारी सहेजें|నమోదు భద్రపరచండి
Check-in saved.|जानकारी सहेजी गई।|నమోదు భద్రపరిచారు.
Reminders|रिमाइंडर|రిమైండర్లు
Quiet hours|शांत समय|నిశ్శబ్ద సమయం
From|से|నుంచి
Until|तक|వరకు
Every Sunday|हर रविवार|ప్రతి ఆదివారం
Save reminders|रिमाइंडर सहेजें|రిమైండర్లు భద్రపరచండి
`;
export const nutritionTerms:Record<string,TranslationPair>=Object.fromEntries(foods.trim().split('\n').map(line=>{const [en,hi,te]=line.split('|');return [en,[hi,te] as const]}));
