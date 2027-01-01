import React,{useContext} from 'react';
import {useAnimatedScrollHandler,type SharedValue} from 'react-native-reanimated';
export const Offset=React.createContext<SharedValue<number>|null>(null);
export function useTrackingScroll(){
 const y=useContext(Offset);
 return useAnimatedScrollHandler(e=>{if(y)y.value=Math.max(0,e.contentOffset.y)});
}
