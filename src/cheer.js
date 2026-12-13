// Tonight's controls live in this tab. Saved family settings still define the outer pool.
(() => {
'use strict'
const key='xmas-cheer-v1'
const levels=[
 ['Surprise me','A little of everything.'],
 ['Die Hard','It’s December. The defense rests.'],
 ['Festivus','Christmas, with a few grievances.'],
 ['Office Christmas Party','The holiday gets the plot moving.'],
 ['It’s a Wonderful Life','A little Christmas changes everything.'],
 ['Miracle on 34th Street','Christmas all the way down.']
]
const moods={
 laugh:['Make Us Laugh','Comedy','M3 9Q12 2 21 9L20 16Q12 26 4 16Z M6 12q2-3 4 0m4 0q2-3 4 0M8 15q4 5 8 0'],
 feels:['Give Us the Feels','Heart','M12 21L4 13C-2 6 7 1 12 7C17 1 26 6 20 13Z'],
 nostalgia:['Take Me Back','Nostalgia','M3 7H21V20H3Z M8 3l4 4 4-4 M6 10h9v7H6Z M18 11v.5M18 15v.5'],
 music:['Sing Along','Music','M8 17V6L20 3V15 M8 10l12-3 M8 17a3 2.5 0 1 0 0 .2 M20 15a3 2.5 0 1 0 0 .2'],
 kids:['Kids Are Still Awake','Kids awake','M12 2l3 7 7 .5-5.5 5 1.5 7-6-4-6 4 1.5-7-5.5-5L9 9Z'],
 adults:['Kids Are Finally Asleep','After hours','M19 16A9 9 0 0 1 8 4a9 9 0 1 0 11 12Z M17 3v6m-3-3h6']
}
const rating=e=>window.christmasCourt?.level(e)??window.cheerData[e.id]?.level
let state={level:0,mood:''}
try{
 const saved=JSON.parse(sessionStorage.getItem(key))
 if(saved&&Number.isInteger(saved.level)&&levels[saved.level]&&(saved.mood===''||Object.hasOwn(moods,saved.mood)))state=saved
}catch{}
const active=()=>!!(state.level||state.mood)
function choose(level,mood){
 state={level,mood}
 try{sessionStorage.setItem(key,JSON.stringify(state))}catch{}
}
function matches(ep,{level,mood}=state){
 const info=window.cheerData[ep.id]
 return (!mood||info?.moods.includes(mood))&&(!level||Math.abs(rating(ep)-level)<=1)
}
function affinity(ep){
 return !state.level||rating(ep)===state.level?1:.18
}
const label=()=>[state.level&&levels[state.level][0],state.mood&&moods[state.mood][1]].filter(Boolean).join(' · ')||'Cheer-O-Meter'
window.cheer={matches,affinity,active,choose,label,levels,moods,rating,get state(){return {...state}}}
})()
