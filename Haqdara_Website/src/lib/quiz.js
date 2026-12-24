// Questions, scoring and matching for "Kitna haq hai tumhara?"
// [points, what the maker reads, what the guesser reads (N is the maker)]
export const ASK=[
 [15,'Mujhe gussa aaye toh?','N ko gussa aaye toh?'],
 [18,'Mera din bura ho toh mujhe kya chahiye?','N ka din bura ho toh kya chahiye?'],
 [20,'Raat ko neend na aaye toh main?','Raat ko neend na aaye toh N?'],
 [22,'Tumhe pehli baar dekha toh dil ne kaha?','Tumhe pehli baar dekha toh N ke dil ne kaha?'],
 [25,'Tumhari kaunsi baat sabse pyaari hai?','N ko tumhari kaunsi baat sabse pyaari hai?']];
const plain=s=>s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'')||s.trim();
// same answer, allowing a small spelling slip in longer words
export function alike(a,b){a=[...plain(a)];b=[...plain(b)];if(a.join('')===b.join(''))return true;const m=Math.min(a.length,b.length);if(m<5)return false;
  let r=b.map((_,j)=>j+1);r.unshift(0);for(let i=1;i<=a.length;i++){let d=r[0];r[0]=i;for(let j=1;j<=b.length;j++){const t=r[j];r[j]=Math.min(r[j]+1,r[j-1]+1,d+(a[i-1]===b[j-1]?0:1));d=t}}return r[b.length]<=(m>8?2:1)}
export const points=q=>q.ok.reduce((n,v,i)=>n+(v?ASK[i][0]:0),0);
export const verdict=n=>n===100?'Poora haq. Ab yeh official hai.':n>=75?'Itna toh koi nahi jaanta.':n>=45?'Haq ban raha hai, dheere dheere.':n>0?'Thoda aur waqt saath bitao.':'Pehle chai par milte hain, phir haq ki baat.';
