import React from 'react';import {View} from 'react-native';

// The browser has no island or home bar, so the insets are set by hand.
const wide=()=>window.innerWidth>=500||new URLSearchParams(location.search).has('island'),I=()=>wide()?{top:59,left:0,right:0,bottom:34}:{top:12,left:0,right:0,bottom:20},F=()=>({x:0,y:0,width:wide()?393:window.innerWidth,height:wide()?852:window.innerHeight});
export const SafeAreaInsetsContext=React.createContext(I()),SafeAreaFrameContext=React.createContext(F());
export const initialWindowMetrics={insets:I(),frame:F()};
export const SafeAreaProvider=({children})=><View style={{flex:1}}>{children}</View>;
export const useSafeAreaInsets=I,useSafeAreaFrame=F;
export const SafeAreaView=({edges,style,...p})=><View {...p} style={[style,{paddingTop:I().top,paddingBottom:!edges||edges.includes('bottom')?I().bottom:0}]}/>;
