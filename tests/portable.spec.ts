import { test,expect } from '@playwright/test'
import { encodePortable,readPortable,portableName } from '../src/portable'

test('RealTM-Austauschdateien erhalten Bilder, Unicode und alte JSON-Daten',async()=>{
 const sample={name:'Schöne Grüße 🎬',layers:[{data:'data:image/png;base64,abc'}]}
 const encoded=encodePortable(sample,'layout')
 expect(await readPortable(encoded,'layout')).toEqual(sample)
 await expect(readPortable(encoded,'pose')).rejects.toThrow('inkompatibel')
 const legacy=new Blob([JSON.stringify(sample)])
 expect(await readPortable(legacy,'layout')).toEqual(sample)
 expect(portableName('SMP: 1 / 2?','layout')).toBe('RealTM – SMP 1 2.rrlayout')
 expect(portableName('Kämpfer *','pose')).toBe('RealTM – Kämpfer.rrpose')
})

test('Beschädigte, abgeschnittene und übergroße Posendateien werden abgewiesen',async()=>{
 const sample={format:'realtm-poses/1',poses:[{name:'Hero',pose:{head:[1,2,-3]}}]}
 const encoded=encodePortable(sample,'pose')
 expect(await readPortable(encoded,'pose')).toEqual(sample)
 const bytes=new Uint8Array(await encoded.arrayBuffer())
 bytes[bytes.length-8]^=1
 await expect(readPortable(new Blob([bytes]),'pose')).rejects.toThrow('beschädigt')
 await expect(readPortable(encoded.slice(0,8),'pose')).rejects.toThrow('beschädigt')
 bytes.fill(255,bytes.length-4)
 await expect(readPortable(new Blob([bytes]),'pose')).rejects.toThrow('beschädigt')
})

