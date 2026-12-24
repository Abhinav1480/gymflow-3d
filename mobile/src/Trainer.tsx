import {useLocale,useTranslate} from './language';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View} from 'react-native';
import {WebView, WebViewMessageEvent} from 'react-native-webview';
import {pickableRegions,regionFamilies} from './trainer/regions';
import {matchesMuscle} from './catalogDetails';
import {exercises} from './exerciseCatalog';
import {routines, trainerId} from './trainer/routines';
import {stage} from './trainer/stage';
import {controls} from './trainer/controls';
export {TRAINER_EXERCISES, hasTrainerAnimation} from './trainer/routines';

type Props = {
  exercise?: string;
  compact?: boolean;
  explorer?: boolean;
  onMuscleSelect?: (muscle: string)=>void;
};
const muscles:readonly string[]=pickableRegions;
const catalogById=new Map(exercises.map(e=>[e.id,e]));
function regionsFor(id:string,family:string){
 const options=regionFamilies[family]??[family],exercise=catalogById.get(id);
 const found=exercise?options.filter(r=>matchesMuscle(exercise,r)):[];
 return found.length?found:options;
}
const theme = {lime:'#C4F565', ink:'#111618', text:'#F6F8F3', muted:'#B5BEB8', edge:'#36403B'};
function Button({text,label,active=false,onPress}:{text:string;label?:string;active?:boolean;onPress:()=>void}) {
  const tr=useTranslate();
  return <Pressable accessibilityRole="button" accessibilityLabel={tr(label??text)} accessibilityState={{selected:active}} onPress={onPress}
    style={({pressed})=>[s.button,active&&s.active,pressed&&{opacity:.66}]}>
    <Text style={[s.buttonText,active&&{color:theme.lime}]}>{tr(text)}</Text></Pressable>;
}
export default function Trainer(props:Props) {
  return <TrainerPanel key={String(props.exercise)+String(props.explorer)} {...props}/>;
}
function TrainerPanel({exercise,compact=false,explorer=false,onMuscleSelect}:Props) {
  const tr=useTranslate();
  const {height:screenHeight}=useWindowDimensions();
  const scrubWidth=useRef(1);
  const [query,setQuery]=useState(''), [limit,setLimit]=useState(24), [panMode,setPanMode]=useState(false);
  const locale=useLocale();
  const [chosen,setChosen]=useState(exercise?trainerId(exercise):'squat');
  const [body,setBody]=useState(explorer&&!exercise);
  const [fullscreen,setFullscreen]=useState(false);
  const [library,setLibrary]=useState(false);
  const matches=useMemo(()=>library?routines.filter(r=>(r[1]+' '+tr(r[1])+' '+tr(r[2])).toLowerCase().includes(query.trim().toLowerCase())):[],[library,query,locale]);
  const [muscle,setMuscle]=useState('');
  const [cameraTools,setCameraTools]=useState(false);
  const [overlay,setOverlay]=useState(true);
  const [playing,setPlaying]=useState(!body);
  const [loop,setLoop]=useState(true);
  const [speed,setSpeed]=useState(1);
  const [phase,setPhase]=useState(0);
  const [error,setError]=useState('');
  const [rev,reload]=useState(0);
  const cursor=useRef(0), web=useRef<WebView>(null);
  const selected=routines.find(r=>r[0]===chosen);
  const config=useMemo(()=>({id:body?'map':chosen,primary:body?'':selected?.[2]||'',secondary:body?'':selected?.[3]||'',
    primaryRegions:body?[]:regionsFor(chosen,selected?.[2]||''),secondaryRegions:body?[]:regionsFor(chosen,selected?.[3]||''),explorer:body}),[body,chosen,selected]);
  const related=useMemo(()=>muscle?routines.filter(r=>{const e=catalogById.get(r[0]);return e&&matchesMuscle(e,muscle)}):[],[muscle]);
  const source=useMemo(()=>({html:'<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"/><style>*{margin:0}html,body,canvas{width:100%;height:100%;overflow:hidden;background:#030405}canvas{display:block;touch-action:none}</style></head><body><canvas aria-label="Articulated 3D human"></canvas><script>try{const cfg='+JSON.stringify(config)+';'+stage+controls+'}catch(e){window.ReactNativeWebView.postMessage(JSON.stringify({type:"error",value:"3D rendering is unavailable on this device."}))}</script></body></html>'}),[]);
  const command=(key:string,value:unknown=null)=>web.current?.injectJavaScript('window.command && window.command('+JSON.stringify(key)+','+JSON.stringify(value)+');true;');
  useEffect(()=>{command('scene',config)},[config]);
  const seek=(value:number)=>{cursor.current=value;setPhase(value);setPlaying(false);command('seek',value)};
  const selectMuscle=(name:string)=>{setMuscle(name);setOverlay(true);command('select',name)};
  const receive=(e:WebViewMessageEvent)=>{
    let m:{type:string;value:unknown};try{m=JSON.parse(e.nativeEvent.data)}catch{return}
    if(m.type==='phase'&&typeof m.value==='number'){cursor.current=m.value;setPhase(m.value)}
    if(m.type==='playing')setPlaying(Boolean(m.value));
    if(m.type==='muscle'&&muscles.includes(String(m.value)))selectMuscle(String(m.value));
    if(m.type==='error')setError(String(m.value));
    if(m.type==='ready'){command('scene',config);command('panMode',panMode);command('seek',cursor.current);command('speed',speed);command('loop',loop);command('overlay',overlay);if(muscle)command('select',muscle);command('play',playing)}
  };
  const change=(id:string,map:boolean)=>{setChosen(id);setBody(map);setPlaying(!map);setOverlay(true);cursor.current=0;setPhase(0);setMuscle('');setLibrary(false);setError('')};
  if(!selected&&!body)return <View style={s.panel}><Text style={s.title}>{tr('Movement guide')}</Text><Text style={s.note}>{tr('A 3D demonstration is unavailable for this exercise.')}</Text></View>;
  const panel=(full:boolean)=><View style={[s.panel,full&&{flex:1,borderRadius:0}]}>
    <View style={s.heading}><View style={{flex:1}}><Text style={s.kicker}>{tr(body?'ANATOMY ATLAS':'MOVEMENT STUDIO')}</Text>
    <Text style={s.title}>{tr(body?'Muscle explorer':selected?.[1]??'')}</Text></View><Button text={full?'Close':'Expand'} onPress={()=>setFullscreen(!full)}/></View>
    {!exercise&&<View style={s.row}><Button text="Muscle map" active={body} onPress={()=>change(chosen,true)}/><Button text="Demonstrations" active={!body} onPress={()=>setLibrary(!library)}/></View>}
    {library&&<View style={{gap:8}}>
      <TextInput value={query} onChangeText={v=>{setQuery(v);setLimit(24)}} style={s.search} placeholderTextColor={theme.muted} placeholder={tr('Search exercises')} accessibilityLabel={tr('Search exercises')}/>
      <View style={s.row}>{matches.slice(0,limit).map(r=><Button key={r[0]} text={r[1]} onPress={()=>change(r[0],false)}/>)}</View>
      {matches.length>limit&&<Button text="Show more" onPress={()=>setLimit(limit+24)}/>}
      {!matches.length&&<Text style={s.note}>{tr('No matching exercises.')}</Text>}
    </View>}
    <View style={[s.stage,{height:compact?238:330},full&&{height:Math.max(300,screenHeight*.64)}]}>
      {error?<View style={s.error}><Text style={s.note}>{tr(error)}</Text><Button text="Reload viewer" onPress={()=>{setError('');reload(rev+1)}}/></View>:
      <WebView key={rev} ref={web} source={source} style={{backgroundColor:'#030405'}} originWhitelist={['*']}
        allowFileAccess={false} allowFileAccessFromFileURLs={false} allowUniversalAccessFromFileURLs={false}
        onShouldStartLoadWithRequest={request=>request.url==='about:blank'||request.url.startsWith('data:text/html')}
        androidLayerType="hardware" javaScriptEnabled domStorageEnabled={false} scrollEnabled={false}
        onError={()=>setError('The 3D viewer could not start.')} onMessage={receive}/>}
    </View>
    <Text style={s.note}>{tr('Drag to rotate · Pinch to zoom · Pan with two fingers')}</Text>
    <View style={s.row}><Button text="Camera" active={cameraTools} onPress={()=>setCameraTools(!cameraTools)}/>{cameraTools&&['Front','Side','Rear','Reset'].map(x=><Button key={x} text={x} onPress={()=>command('camera',x.toLowerCase())}/>)}
      <Button text="Muscles" active={overlay} onPress={()=>{command('overlay',!overlay);setOverlay(!overlay)}}/></View>
    {cameraTools&&<View style={s.row}><Button text="−" label="Zoom out" onPress={()=>command('zoom',.85)}/><Button text="+" label="Zoom in" onPress={()=>command('zoom',1.18)}/>
      {muscle&&<Button text="Focus" onPress={()=>command('focus',muscle)}/>}
      <Button text="Pan" active={panMode} onPress={()=>{command('panMode',!panMode);setPanMode(!panMode)}}/></View>}
    {!body&&selected&&<>
      <View accessibilityRole="adjustable" accessibilityLabel={tr('Animation position')}
        accessibilityValue={{min:0,max:100,now:Math.round(phase*100)}} accessibilityActions={[{name:'increment'},{name:'decrement'}]}
        onAccessibilityAction={e=>seek(Math.max(0,Math.min(1,phase+(e.nativeEvent.actionName==='increment'?.05:-.05))))}
        onLayout={e=>{scrubWidth.current=e.nativeEvent.layout.width}}
        onStartShouldSetResponder={()=>true} onResponderTerminationRequest={()=>false}
        onResponderGrant={e=>seek(Math.max(0,Math.min(1,e.nativeEvent.locationX/scrubWidth.current)))}
        onResponderMove={e=>seek(Math.max(0,Math.min(1,e.nativeEvent.locationX/scrubWidth.current)))}
        style={{height:36,justifyContent:'center'}}>
        <View pointerEvents="none" style={s.progress}><View style={[s.fill,{width:(Math.round(phase*100)+'%') as `${number}%`}]}/></View>
      </View>
      <View style={s.row}><Button text={playing?'Pause':'Play'} active={playing} onPress={()=>{command('play',!playing);setPlaying(!playing)}}/>
        <Button text="Replay" onPress={()=>{command('replay');setPlaying(true)}}/><Button text="Loop" active={loop} onPress={()=>{command('loop',!loop);setLoop(!loop)}}/>
        <Button text={speed+'×'} onPress={()=>{const v=speed===1?.5:speed===.5?.75:speed===.75?1.5:1;command('speed',v);setSpeed(v)}}/></View>
      <View style={s.row}>{[0,.5,1].map((t,i)=><Button key={i} text={(i+1)+' · '+tr(selected[4+i])} onPress={()=>seek(t)}/>)}</View>
      {overlay&&<Text style={s.note}><Text style={{color:'#FF796E'}}>{tr('Primary')} · {tr(selected[2])}</Text>{selected[3] ? <Text style={{color:'#79ED99'}}>{'   '}{tr('Secondary')} · {tr(selected[3])}</Text>:null}</Text>}
    </>}
    {body&&<><Text style={s.note}>{tr('Tap a muscle on the model or choose a group below.')}</Text><View style={s.row}>{muscles.map(m=><Button key={m} text={m} active={m===muscle} onPress={()=>selectMuscle(m)}/>)}</View></>}
    {!!muscle&&<View style={{gap:8}}>
      <Text style={s.kicker}>{tr(muscle)} · {tr('Related exercises')}</Text>
      <View style={s.row}>{related.slice(0,6).map(r=><Button key={r[0]} text={r[1]} onPress={()=>change(r[0],false)}/>)}</View>
      {onMuscleSelect&&<Button text="Exercise library" onPress={()=>onMuscleSelect(muscle)}/>}
      {!related.length&&<Text style={s.note}>{tr('No animated exercises in this group yet.')}</Text>}
    </View>}
  </View>;
  return fullscreen?<Modal visible animationType="fade" onRequestClose={()=>setFullscreen(false)}><SafeAreaView style={{flex:1,backgroundColor:theme.ink}}><ScrollView contentContainerStyle={{flexGrow:1}}>{panel(true)}</ScrollView></SafeAreaView></Modal>:panel(false);
}
const s=StyleSheet.create({
  panel:{backgroundColor:theme.ink,borderRadius:20,borderColor:theme.edge,borderWidth:1,padding:14,gap:11},
  heading:{flexDirection:'row',alignItems:'center',gap:8},kicker:{color:theme.lime,fontWeight:'700',fontSize:10,letterSpacing:1.7},
  title:{color:theme.text,fontSize:23,fontWeight:'700',marginTop:4},stage:{overflow:'hidden',borderRadius:12,backgroundColor:'#030405'},
  note:{color:theme.muted,fontSize:13,lineHeight:19},row:{flexDirection:'row',flexWrap:'wrap',gap:6},
  button:{borderWidth:1,borderColor:theme.edge,borderRadius:12,paddingHorizontal:11,minHeight:44,maxWidth:'100%',justifyContent:'center'},
  active:{borderColor:'#789947',backgroundColor:'#242D1F'},buttonText:{color:theme.text,fontSize:13,fontWeight:'600'},
  search:{backgroundColor:'#202827',color:theme.text,borderRadius:10,padding:12,fontSize:15},progress:{height:7,borderRadius:2,overflow:'hidden',backgroundColor:theme.edge},fill:{height:7,backgroundColor:theme.lime},
  error:{flex:1,justifyContent:'center',alignItems:'center',gap:12},
});
