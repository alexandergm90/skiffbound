import React,{useState} from 'react';
import {Image,Pressable,Text,View} from 'react-native';
import Svg,{Path} from 'react-native-svg';
import {art} from './art';
import {fish} from './catalog';
import {catchPrice,type Catch} from './campaign';
const plain=(c:Catch)=>catchPrice(c);
import {menu,paint} from './HarborMenu';
import {Icon} from './ui';

export function HaulTray({stock,order,selected,inspect,height,priceOf=plain}:{stock:Catch[];order:number[];selected?:number;inspect:(id:number)=>void;height:number;priceOf?:(c:Catch)=>number}){
 const [page,setPage]=useState(0);
 const pages=Math.max(1,Math.ceil(order.length/3)),current=Math.min(page,pages-1);
 return <View style={{gap:4}}>
  <View style={{flexDirection:'row',gap:5,padding:7,height,borderColor:'#215e69',borderWidth:4,borderRadius:23,backgroundColor:'#f9edcc',borderBottomWidth:8}}>
   {[0,1,2].map(i=>{const c=stock.find(v=>v.id===order[current*3+i]);const reserved=c?.reserved!=null;
    const ice=<Svg width="100%" height="100%" viewBox="0 0 90 130" preserveAspectRatio="xMidYMid slice">
     <Path d="m4 11 18-8 13 13-3 18-18 3L1 25Zm44 3 22-9 16 9-5 21-18 7-16-13ZM8 53l19-11 16 10-1 18-19 11-17-10Zm46 0 23-13 14 13-4 17-18 7-16-10ZM-4 100l18-16 21 7 4 19-18 14-24-8Zm49-4 19-15 23 8 2 17-16 18-24-6Z" fill="#d3eeea" opacity={.55}/>
    </Svg>;
    return <View key={i} style={{flex:1,borderRadius:11,overflow:'hidden',backgroundColor:'#94babe',borderColor:c && c.id===selected ? paint.red:'#a2b6ae',borderWidth:2}}>
      {ice}{c&&<Pressable accessibilityRole="button" accessibilityLabel={fish[c.species].name+', '+c.kg.toFixed(2)+' kg, '+priceOf(c)+' coins'+(reserved?', reserved':'')} onPress={()=>inspect(c.id)}
        style={{position:'absolute',inset:0,alignItems:'center',justifyContent:'center'}}>
        <Image source={art[c.species]} resizeMode="contain" style={{width:height*.89,height:height*.45,transform:[{rotate:'-59deg'}]}}/>
        <View style={{position:'absolute',bottom:5,right:3,backgroundColor:paint.cream,borderColor:'#a87b4e',borderWidth:1,paddingVertical:2,paddingHorizontal:4,borderRadius:3,transform:[{rotate:'-6deg'}]}}>
          <Text style={[menu.lettering,{fontSize:reserved?10:12,color:reserved?paint.red:paint.deep}]}>{reserved?'RESERVED':priceOf(c)+' c'}</Text></View>
      </Pressable>}</View>})}
  </View>
  {pages>1 && <View style={{alignSelf:'center',flexDirection:'row',alignItems:'center',backgroundColor:paint.cream,borderRadius:14}}>
   <Pressable accessibilityRole="button" accessibilityLabel="Previous tray" disabled={current===0} onPress={()=>setPage(current-1)} style={{padding:10,opacity:current===0 ? .3 : 1}}><Icon name="back" size={18}/></Pressable>
   <Text style={menu.note}>Tray {current+1} / {pages}</Text>
   <Pressable accessibilityRole="button" accessibilityLabel="Next tray" disabled={current+1===pages} onPress={()=>setPage(current+1)} style={{padding:10,opacity:current+1===pages ? .3 : 1}}><Icon name="arrow" size={18}/></Pressable></View>}
 </View>;
}
