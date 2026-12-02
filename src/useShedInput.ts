import {useRef} from 'react';
import type {GestureResponderEvent} from 'react-native';
import type {XY} from './shed';

export function useShedInput(side:number, begin:(at:XY)=>void, move:(at:XY)=>void, end:(at:XY)=>void, cancel:()=>void) {
  const active=useRef<string | null>(null);
  const lastTouch=useRef<{time:number;pos:XY} | null>(null);
  function pointer(e:GestureResponderEvent) {
    // On touch-capable browsers a synthetic mousemove can arrive at the last mouse position mid-stroke.
    const event=e.nativeEvent as GestureResponderEvent['nativeEvent'] & {type?:string};
    return (event.type?.startsWith('mouse')?'mouse':'touch')+event.identifier;
  }
  const point=(e:GestureResponderEvent)=>({x:e.nativeEvent.locationX*320/side,y:e.nativeEvent.locationY*320/side});
  return {
    onStartShouldSetResponder:()=>true,
    onResponderTerminationRequest:()=>false,
    onResponderGrant:(e:GestureResponderEvent)=>{
      const key=pointer(e),pos=point(e),previous=lastTouch.current;
      // Some browsers send a complete mouse click immediately after a finger tap.
      if(key.startsWith('mouse') && previous && Date.now()-previous.time<500 &&
        Math.hypot(pos.x-previous.pos.x,pos.y-previous.pos.y)<3)return;
      active.current=key;
      begin(pos);
    },
    onResponderMove:(e:GestureResponderEvent)=>{if(active.current===pointer(e))move(point(e));},
    onResponderRelease:(e:GestureResponderEvent)=>{
      if(active.current!==pointer(e))return;
      const pos=point(e);
      if(active.current.startsWith('touch'))lastTouch.current={time:Date.now(),pos};
      active.current=null;
      end(pos);
    },
    onResponderTerminate:()=>{active.current=null;cancel();},
  };
}
