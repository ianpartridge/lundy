// Below this the overview includes extensive flat water returns, not surveyed rock.
export const lowestLevel=-2.5
export const highestLevel=5
export const forecastUrl='https://marine-api.open-meteo.com/v1/marine?latitude=51.175&longitude=-4.64&hourly=sea_level_height_msl&past_days=1&forecast_days=3&timeformat=unixtime&cell_selection=sea'
export const hour=3600000
// The model turns early at Lundy. Delay the whole series once, leaving the UK clock and heights unchanged.
const lundyDelayMs=33*60_000
export interface Forecast {start:number; levels:number[]}

export function parseForecast(data:any):Forecast{
  const times=data?.hourly?.time, levels=data?.hourly?.sea_level_height_msl
  if(data?.hourly_units?.time!=='unixtime'||data.hourly_units.sea_level_height_msl!=='m'||
     !Array.isArray(times)||!Array.isArray(levels)||times.length!==levels.length||
     times.length<28||!times.every((t,i)=>Number.isFinite(t)&&t===times[0]+3600*i)||
     !levels.every(v=>Number.isFinite(v)&&Math.abs(v)<10))throw Error('Invalid marine forecast')
  return {start:times[0]*1000+lundyDelayMs,levels}
}

// Hourly samples with centred slopes give a smooth curve through high and low water.
export function levelAt({start,levels}:Forecast,time:number){
  const x=(time-start)/hour,i=Math.floor(x),t=x-i
  if(i<1||i+2>=levels.length)throw Error('Outside forecast')
  const a=levels[i],b=levels[i+1],m=(b-levels[i-1])/2,n=(levels[i+2]-a)/2
  return a+t*(m+t*(3*(b-a)-2*m-n+t*(2*(a-b)+m+n)))
}

export function predict(f:Forecast,now:number){
  const height=levelAt(f,now)
  const step=hour/60
  const rising=levelAt(f,now+step)>height
  let last=height
  for(let t=now+step;t<=now+12*hour;t+=step){
    const level=levelAt(f,t)
    if(rising?level<last:level>last)return {height,rising,turn:t-step}
    last=level
  }
  throw Error('No turning point')
}

// Find a complete cycle inside the graph, preferring a start near the cursor.
// Sample on a fixed minute grid so a paused or replayed cycle stays reproducible.
export function tidalCycle(f:Forecast,centre:number,cursor:number){
  const minute=hour/60
  const turns:number[]=[]
  let previous=levelAt(f,centre-12*hour-minute)
  let current=levelAt(f,centre-12*hour)
  let rising=current>previous
  for(let i=-720;i<=720;i++){
    const time=centre+i*minute
    const next=levelAt(f,time+minute)
    if(rising?next<current:next>current){
      turns.push(time)
      rising=!rising
    }
    current=next
  }
  if(turns.length<3)throw Error('No complete tide cycle')
  const starts=turns.slice(0,-2)
  const index=starts.reduce((best,t,i)=>Math.abs(t-cursor)<Math.abs(starts[best]-cursor)?i:best,0)
  return {start:turns[index],end:turns[index+2]}
}
