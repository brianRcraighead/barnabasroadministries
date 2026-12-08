// Login-only verification. The publishing API and public website never load this widget.
export function mountLoginChallenge(root,error){let ready,widget;
 const prepare=()=>ready??=(async()=>{const response=await fetch('/api/login-config',{cache:'no-store'});const config=await response.json();if(!response.ok)throw Error(config.error||'Unable to load sign-in verification.');if(!config.enabled)return;
 root.hidden=false;await new Promise((resolve,reject)=>{if(window.turnstile)return resolve();const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';script.async=false;script.onload=resolve;script.onerror=()=>{script.remove();reject(Error('Sign-in verification could not load. Check your connection and try again.'));};document.head.append(script);});
 await new Promise(resolve=>window.turnstile.ready(resolve));widget=window.turnstile.render(root,{sitekey:config.siteKey,action:'studio-login',theme:'light',size:'flexible','error-callback':()=>{error.textContent='Verification failed to load. Check your connection, then try again.';},'expired-callback':()=>{error.textContent='Verification expired. Please complete it again.';}});
 })().catch(e=>{ready=null;throw e;});
 return {prepare,async token(){await prepare();if(widget===undefined)return '';const token=window.turnstile.getResponse(widget);if(!token)throw Error('Please complete the security verification before signing in.');return token;},reset(){if(widget!==undefined)window.turnstile.reset(widget);}};
}
