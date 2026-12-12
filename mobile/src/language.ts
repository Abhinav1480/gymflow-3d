import {exerciseTerms} from './exerciseLanguage';
import {nutritionTerms} from './nutritionLanguage';
import {workflowTerms,localizedLocale} from './workflowLanguage';
import {createContext,useContext} from 'react';
export type Language='English'|'हिन्दी'|'తెలుగు';
export const LanguageContext=createContext<Language>('English');
// Keys are display strings only. Storage keys and exercise IDs are language-independent.
const labels:Record<string,[string,string]>={
 'Planner':['योजना','ప్రణాళిక'],'Library':['लाइब्रेरी','లైబ్రరీ'],'Weekly planner':['साप्ताहिक योजना','వారపు ప్రణాళిక'],'Weekly plan':['साप्ताहिक योजना','వారపు ప్రణాళిక'],
 'Exercise library':['व्यायाम लाइब्रेरी','వ్యాయామాల లైబ్రరీ'],'Choose an exercise':['व्यायाम चुनें','వ్యాయామం ఎంచుకోండి'],'Search exercises':['व्यायाम खोजें','వ్యాయామాలు వెతకండి'],
 'Filters':['फ़िल्टर','ఫిల్టర్లు'],'Favorites':['पसंदीदा','ఇష్టమైనవి'],'Compare':['तुलना','పోల్చండి'],'Equipment':['उपकरण','పరికరాలు'],'Experience':['अनुभव','అనుభవం'],'Muscle group':['मांसपेशी समूह','కండరాల సమూహం'],'All':['सभी','అన్నీ'],
 'Beginner':['शुरुआती','ప్రారంభ స్థాయి'],'Intermediate':['मध्यम','మధ్యస్థం'],'Advanced':['उन्नत','అధునాతనం'],'Bodyweight':['शरीर का वज़न','శరీర బరువు'],
 'Workout templates':['वर्कआउट टेम्पलेट','వ్యాయామ నమూనాలు'],'Save current':['मौजूदा योजना सहेजें','ప్రస్తుత ప్రణాళికను భద్రపరచండి'],'Share routine':['दिनचर्या साझा करें','ప్రణాళిక పంచుకోండి'],
 'Rest & recovery':['आराम और रिकवरी','విశ్రాంతి'],'Bodyweight basics':['बुनियादी व्यायाम','ప్రాథమిక వ్యాయామాలు'],'Easy mobility':['हल्के गतिशीलता व्यायाम','తేలికపాటి కదలికలు'],
 'Start workout':['वर्कआउट शुरू करें','వ్యాయామం ప్రారంభించండి'],'Live session':['चालू सत्र','ప్రస్తుత సెషన్'],'Workout duration':['वर्कआउट की अवधि','వ్యాయామ సమయం'],
 'Session journal':['सत्र डायरी','సెషన్ డైరీ'],'Finish & save':['समाप्त कर सहेजें','ముగించి భద్రపరచండి'],'Record a set':['सेट दर्ज करें','సెట్ నమోదు చేయండి'],'Log set':['सेट सहेजें','సెట్ భద్రపరచండి'],'Reps':['दोहराव','పునరావృతాలు'],'Seconds':['सेकंड','సెకన్లు'],
 'Record':['दर्ज करें','నమోదు చేయండి'],'End':['समाप्त','ముగించండి'],'Pause':['रोकें','ఆపండి'],'Resume':['फिर शुरू करें','కొనసాగించండి'],'Skip':['छोड़ें','దాటవేయండి'],'Replace':['बदलें','మార్చండి'],'Remove':['हटाएँ','తొలగించండి'],'Cancel':['रद्द करें','రద్దు'],'Next exercise':['अगला व्यायाम','తదుపరి వ్యాయామం'],'End rest':['आराम समाप्त','విశ్రాంతి ముగించండి'],'Load (kg)':['भार (किग्रा)','బరువు (కిలోలు)'],
 'Food diary':['भोजन डायरी','ఆహార డైరీ'],'Nutrition diary':['पोषण डायरी','పోషణ డైరీ'],'Breakfast':['नाश्ता','అల్పాహారం'],'Lunch':['दोपहर का भोजन','మధ్యాహ్న భోజనం'],'Snacks':['हल्का नाश्ता','చిరుతిండి'],'Dinner':['रात का भोजन','రాత్రి భోజనం'],'Other':['अन्य','ఇతర'],
 'Search foods':['खाद्य पदार्थ खोजें','ఆహార పదార్థాలు వెతకండి'],'Add food':['भोजन जोड़ें','ఆహారం చేర్చండి'],'Custom food':['अपना खाद्य पदार्थ','సొంత ఆహార పదార్థం'],'Saved meals':['सहेजे गए भोजन','భద్రపరిచిన భోజనాలు'],'Scan barcode':['बारकोड स्कैन करें','బార్‌కోడ్ స్కాన్ చేయండి'],'Recipe builder':['रेसिपी बनाएँ','వంటకం రూపొందించండి'],
 'Recovery journal':['रिकवरी डायरी','విశ్రాంతి డైరీ'],'Recovery diary':['रिकवरी डायरी','విశ్రాంతి డైరీ'],'Past seven days':['पिछले सात दिन','గత ఏడు రోజులు'],'Energy':['ऊर्जा','శక్తి'],'Soreness':['मांसपेशियों में दर्द','కండరాల నొప్పి'],'Adjust workout schedule':['वर्कआउट का समय बदलें','వ్యాయామ ప్రణాళిక మార్చండి'],
 'Training companion':['फ़िटनेस सहायक','ఫిట్‌నెస్ సహాయకుడు'],'Ask':['पूछें','అడగండి'],'Fitness assistant':['फ़िटनेस सहायक','ఫిట్‌నెస్ సహాయకుడు'],'3D Explore':['3D एक्सप्लोर','3D వీక్షణ'],'Achievements':['उपलब्धियाँ','విజయాలు'],'Your progress':['आपकी प्रगति','మీ పురోగతి'],'Activity calendar':['गतिविधि कैलेंडर','కార్యకలాపాల క్యాలెండర్'],'Exercise history':['व्यायाम इतिहास','వ్యాయామ చరిత్ర'],
 'Edit training profile':['प्रोफ़ाइल बदलें','ప్రొఫైల్ సవరించండి'],'Activity analytics':['गतिविधि के आँकड़े','కార్యకలాప వివరాలు'],'Camera form assistant':['कैमरा सहायक','కెమెరా సహాయకుడు'],'Reminder schedule':['रिमाइंडर का समय','రిమైండర్ల సమయాలు'],
 'Personal space':['व्यक्तिगत प्रोफ़ाइल','వ్యక్తిగత ప్రొఫైల్'],'Training tools':['प्रशिक्षण उपकरण','శిక్షణ సాధనాలు'],'Appearance':['दिखावट','రూపం'],'Dark':['डार्क','ముదురు'],'Light':['लाइट','లేత'],'Navigation language':['भाषा','భాష'],'Workout playlist':['वर्कआउट प्लेलिस्ट','వ్యాయామ ప్లేలిస్ట్'],'Backup & privacy':['बैकअप और गोपनीयता','బ్యాకప్ మరియు గోప్యత'],
 'Save playlist link':['प्लेलिस्ट सहेजें','ప్లేలిస్ట్ భద్రపరచండి'],'Open playlist':['प्लेलिस्ट खोलें','ప్లేలిస్ట్ తెరవండి'],'Export my journal':['मेरी डायरी निर्यात करें','నా డైరీ ఎగుమతి చేయండి'],'Sign in':['साइन इन','సైన్ ఇన్'],'Sign out':['साइन आउट','సైన్ అవుట్'],'Create account':['खाता बनाएँ','ఖాతా సృష్టించండి'],
 'Ask your fitness assistant':['सहायक से पूछें','సహాయకుడిని అడగండి'],'Activity history & insights':['गतिविधि इतिहास और आँकड़े','కార్యకలాపాల చరిత్ర'],'Movement lab':['मूवमेंट लैब','కదలికల ల్యాబ్'],'Movement check':['गतिविधि जाँच','కదలికల తనిఖీ'],'Rest timer':['आराम टाइमर','విశ్రాంతి టైమర్'],'Today':['आज','ఈరోజు'],'Back':['वापस','వెనుకకు'],'Continue':['आगे','కొనసాగించండి'],'Save changes':['बदलाव सहेजें','మార్పులు భద్రపరచండి']
};
const index=new Map(Object.entries({...workflowTerms,...nutritionTerms,...exerciseTerms,...labels}).map(([k,v])=>[k.toLowerCase(),v]));
export function translate(value:string,lang:Language):string {
 if(lang==='English') return value;
 const key=value.trim().replace(/\s+/g,' ').toLowerCase();
 const translation=index.get(key)?.[lang==='हिन्दी'?0:1];
 if(translation) return value.slice(0,value.length-value.trimStart().length)+translation+value.slice(value.trimEnd().length);
 return value;
}
export function useLocale(){return localizedLocale(useContext(LanguageContext))}
export function useTranslate(){
 const lang=useContext(LanguageContext);
 function localize(value:string):string;
 function localize(value:unknown):unknown;
 function localize(value:unknown):unknown {
   if(typeof value==='string')return translate(value,lang);
   if(Array.isArray(value))return value.map(v=>localize(v));
   return value;
 }
 return localize;
}
