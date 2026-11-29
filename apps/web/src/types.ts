export type Language='en'|'hi'|'mr';
export type Station={id:string;names:Record<Language,string>;lines:string[]};
export type Network={stations:Station[];lines:Record<string,{id:string;stations:string[];color:string}>;source:{network_source:string;network_checked_on:string}};
export type Leg={line:string;stations:string[];towards:string;schedule:{first_departure:string|null;last_departure:string|null;trips:{id:string;departure:string;arrival:string;source_page:number}[]}};
export type Journey={origin:string;destination:string;stops:number;path:string[];legs:Leg[];interchanges:string[];fare:{status:string;value:number;currency:string;type:string;source_file:string;source_sheet:string}};
export type Snapshot={id?:string;language:Language;state:string;origin:string|null;destination:string|null;route:Journey|null;booking:{id:string;status:string}|null;candidates:string[];message:string};
export type Turn={action?:string;language?:Language;text?:string;origin?:string;destination?:string;station?:string};
export async function api<T>(path:string,body?:unknown):Promise<T>{
 const response=await fetch('/api'+path,body===undefined?undefined:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!response.ok)throw new Error(response.status===404?'session_expired':'request_failed');
 return response.json();
}
