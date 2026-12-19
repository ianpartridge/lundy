import {chromium} from 'playwright-core'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {mkdtemp,mkdir,rename,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const ffmpeg=process.env.LUNDY_FFMPEG??'ffmpeg'
const dir='output/battery'
await mkdir(dir,{recursive:true})
const temp=await mkdtemp(join(tmpdir(),'lundy-battery-pass-'))
const browser=await chromium.launch({channel:'chrome'})
try {
 for(const mode of ['before','after']){
   const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1})
   await page.goto('http://127.0.0.1:5173/?clean&view=battery-cliffs&capturePass'+(mode==='before'?'&terrain=base':'&terrain=battery'))
   await page.waitForSelector('body[data-ready]',{timeout:90000})
   const encoder=spawn(ffmpeg,['-hide_banner','-loglevel','error','-f','image2pipe','-framerate','30','-i','-','-c:v','ffv1',join(temp,mode+'.mkv')],{stdio:['pipe','ignore','inherit']})
   const finished=once(encoder,'close')
   try{
     for(let frame=0;frame<180;frame++){
       const image=await page.evaluate(t=>window.renderBatteryFrame(t),frame/30)
       if(!encoder.stdin.write(Buffer.from(image,'base64')))await once(encoder.stdin,'drain')
     }
   }finally{encoder.stdin.end()}
   const [status]=await finished
   if(status!==0)throw Error('Frame sequence encoding failed')
   await page.close()
 }
 const filter="[0:v][1:v]hstack,pad=iw:ih+40:0:40:color=0x19333b,drawtext=fontfile=/System/Library/Fonts/Helvetica.ttc:text='Before   /   4 m':fontcolor=white:fontsize=20:x=20:y=9,drawtext=fontfile=/System/Library/Fonts/Helvetica.ttc:text='After   /   Native 1 m':fontcolor=white:fontsize=20:x=980:y=9,format=yuv420p"
 execFileSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-i',join(temp,'before.mkv'),'-i',join(temp,'after.mkv'),'-filter_complex',filter,'-c:v','libx264','-crf','16','-movflags','+faststart',dir+'/pass.tmp.mp4'])
 await rename(dir+'/pass.tmp.mp4',dir+'/pass.mp4')
}finally{
 await browser.close()
 await rm(temp,{recursive:true,force:true})
}
