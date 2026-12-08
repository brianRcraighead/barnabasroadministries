export function challengeConfigured(env){return !!(env.TURNSTILE_SITE_KEY||env.TURNSTILE_SECRET_KEY);}
export async function verifyLoginChallenge(request,env,token,send=fetch){
 if(!challengeConfigured(env))return true;
 if(!env.TURNSTILE_SITE_KEY||!env.TURNSTILE_SECRET_KEY)return false;
 if(typeof token!=='string'||!token||token.length>2048)return false;
 const form=new URLSearchParams({secret:env.TURNSTILE_SECRET_KEY,response:token});const ip=request.headers.get('CF-Connecting-IP');if(ip)form.set('remoteip',ip);
 try{const response=await send('https://challenges.cloudflare.com/turnstile/v0/siteverify',{method:'POST',body:form,signal:AbortSignal.timeout(8000)});if(!response.ok)return false;const data=await response.json();return data.success===true&&data.hostname===new URL(request.url).hostname&&data.action==='studio-login';}catch{return false;}
}
