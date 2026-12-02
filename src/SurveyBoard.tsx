import React from 'react';
import { View, Text, Image } from 'react-native';
import type { Save } from './campaign';
import {
  surveys,
  selectSurvey,
  fileSurvey,
  surveyLock,
  type SurveyId,
} from './surveys';
import {art} from './art';
import { menu } from './HarborMenu';
import { Button, u } from './ui';
import { transact } from './store';

export function SurveyBoard({ s }: { s: Save }) {
  const order:SurveyId[]=['silver','channel','headland','reef','reeds'];
  const priority=(id:SurveyId)=>s.surveys?.filed.includes(id)?3:s.surveys?.active===id?0:surveyLock(s,id)?2:1;
  order.sort((a,b)=>priority(a)-priority(b));
  return (
    <>
      {order.map((id) => {
        const survey = surveys[id],
          count = s.surveys?.counts[id] ?? 0;
        const active = s.surveys?.active === id,
          filed = s.surveys?.filed.includes(id);
        const lock = surveyLock(s, id),
          step = survey.steps[count];
        return (
          <View key={id} style={menu.paper}>
            <View style={u.spread}>
              <Image source={art[(step??survey.steps[0]).fish]} resizeMode="contain" style={{width:48,height:31}}/><Text style={[u.sub, { flex: 1 }]}>{survey.name}</Text>
              <Text style={u.small}>
                {filed ? 'Filed' : count + ' / ' + survey.steps.length}
              </Text>
            </View>
            <Text style={u.body}>
              {filed
                ? 'Report filed at Old Harbor.'
                : (lock ??
                  step?.clue ??
                  'All observations recorded. File your report at the pier.')}
            </Text>
            {!filed && !lock && (
              <Text style={u.small}>
                {survey.reward} coins for the report · Keep your catch
              </Text>
            )}
            {!filed &&
              !lock &&
              (step ? (
                active && s.trackedLead?.day!==s.day ? (
                  <Text style={u.small}>Tracking on your skiff</Text>
                ) : (
                  <Button
                    minor
                    onPress={() => transact((save) => selectSurvey(save, id))}
                  >
                    {'Track ' + survey.name}
                  </Button>
                )
              ) : (
                <Button
                  onPress={() => transact((save) => fileSurvey(save, id))}
                >
                  {'File report · ' + survey.reward + ' coins'}
                </Button>
              ))}
          </View>
        );
      })}
    </>
  );
}
