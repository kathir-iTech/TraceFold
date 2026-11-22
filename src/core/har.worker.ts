import { parseHar } from './har';
self.onmessage=(event:MessageEvent<{id:number;text:string}>)=>{try{self.postMessage({id:event.data.id,incident:parseHar(event.data.text)});}catch(error){self.postMessage({id:event.data.id,error:error instanceof Error?error.message:'Unable to parse capture.'});}};
