import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Animated, Easing, Platform, StyleSheet, Text, View, type TextStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { Gear } from './catalog';

type Point = { x: number; y: number };
export type Payout = { from: number; to: number; origin?: Point };
type Anchor = React.RefObject<React.ComponentRef<typeof View> | null>;
export type BoatPayment = Payout & { mount: Anchor; part: Gear };
export type CoinFlight = (Payout | BoatPayment) & { id: number };
const duration = 900;

export function BalanceAmount({ coins, payout, style }: { coins: number; payout?: Payout; style: TextStyle }) {
  const [shown, setShown] = useState(coins);
  const displayed = useRef(coins);
  const counting = payout?.to === coins ? payout : undefined;
  useLayoutEffect(() => {
    if (!counting) {
      displayed.current = coins;
      return;
    }
    const spending = counting.to < counting.from;
    const from = spending ? Math.max(displayed.current, counting.from) : Math.min(displayed.current, counting.from);
    const start = performance.now();
    let frame: number;
    function tick(now: number) {
      const t = Math.max(0, Math.min(1, spending ? (now-start)/820 : (now-start-500)/350));
      const amount = Math.round(from + (coins - from) * t);
      displayed.current = amount;
      setShown(amount);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    setShown(from);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [coins, counting]);
  return <View style={{flexShrink:1}}>
    {counting && <Text aria-hidden numberOfLines={1} style={[style,{opacity:0}]}>{Math.max(coins,counting.from).toLocaleString('en-US')}</Text>}
    <Text testID="harbor-balance-amount" numberOfLines={1} adjustsFontSizeToFit style={[style,counting && StyleSheet.absoluteFill,{textAlign:'right'}]}>
    {(counting ? shown : coins).toLocaleString('en-US')}
    </Text>
  </View>;
}

export function PayoutFlight({ payout, anchor, done }: {
  payout: CoinFlight; anchor: Anchor; done: (id:number) => void;
}) {
  const layer = useRef<React.ComponentRef<typeof View>>(null);
  const [path, setPath] = useState<{ from: Point; to: Point }>();
  const progress = useRef(new Animated.Value(0)).current;
  useLayoutEffect(() => {
    let live = true;
    // All three positions use page coordinates, including safe-area and scroll offsets.
    layer.current?.measure((_x,_y,width,height,left,top) => {
      anchor.current?.measure((_x,_y,w,h,ax,ay) => {
        if (!live) return;
        const wallet = { x:ax-left+w/2, y:ay-top+h/2 };
        if ('mount' in payout) {
          const mount = payout.mount.current;
          if (!mount) { done(payout.id); return; }
          mount.measure((_x,_y,mw,mh,mx,my)=>{
            if (live) setPath({ from:wallet, to:{ x:mx-left+mw/2, y:my-top+mh/2 } });
          });
          return;
        }
        const origin = payout.origin;
        setPath({
          from: origin ? { x:origin.x-left, y:origin.y-top } : { x:width/2, y:height*0.6 },
          to: wallet,
        });
      });
    });
    return () => { live = false; };
  }, [anchor, payout, done]);
  useEffect(() => {
    if (!path) return;
    const animation=Animated.timing(progress,{toValue:1,duration,easing:Easing.linear,
      useNativeDriver:Platform.OS!=='web',isInteraction:false});
    animation.start(({finished})=>{if(finished) done(payout.id);});
    return ()=>animation.stop();
  },[path,progress,payout.id,done]);
  return <View ref={layer} collapsable={false} pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
    {path && [-1, 1, -0.5, 0.6, 0].map((spread,i)=>{
      const a=i*0.075, b=a+0.64;
      const flight=(times:number[],values:number[])=>progress.interpolate({inputRange:times,outputRange:values,extrapolate:'clamp'});
      return <Animated.View key={i} testID={'payout-coin-'+i} style={{position:'absolute',left:-10,top:-10,
        opacity:flight([a,a+0.045,b-0.06,b],[0,1,1,0]),transform:[
          {translateX:flight([a,a+0.18,b],[path.from.x,path.from.x+(path.to.x-path.from.x)*0.12+spread*35,path.to.x])},
          {translateY:flight([a,a+0.18,b],[path.from.y,path.from.y+(path.to.y-path.from.y)*0.48-16,path.to.y])},
          {scaleX:flight([a,a+0.17,a+0.35,b],[0.72,1,0.45,0.8])},
        ]}}>
        <Svg width={20} height={20} viewBox="0 0 20 20">
          <Circle cx={10} cy={11} r={8} fill="#ad761e"/><Circle cx={10} cy={9} r={8} fill="#ffd364" stroke="#ad761e"/>
          <Circle cx={10} cy={9} r={5.5} fill="none" stroke="#d39933"/><Path d="M5 7q1-3 4-3" fill="none" stroke="#fff1d4" strokeWidth={1.5}/>
        </Svg>
      </Animated.View>;
    })}
  </View>;
}
