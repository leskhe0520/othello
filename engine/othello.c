// 오델로 엔진. 판은 비트 두 개(둘 사람, 상대)로 적고 a1=0, h8=63.
//  중반: 반복 심화 PVS, 치환표, 다중 확률 가지치기   종반: 끝까지 정확히 읽기
//  평가 자료는 자가 대국으로 직접 학습했다. 값의 단위는 돌 하나의 1/32
#include <stdint.h>
typedef uint64_t u64; typedef uint32_t u32; typedef int16_t i16;
#ifdef __wasm__
__attribute__((import_module("e"),import_name("now"))) double now(void);
#define API __attribute__((visibility("default")))
void*memset(void*d,int c,unsigned long n){unsigned char*p=d;while(n--)*p++=c;return d;}
void*memcpy(void*d,const void*s,unsigned long n){unsigned char*p=d;const unsigned char*q=s;while(n--)*p++=*q++;return d;}
#else
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
static double now(void){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return t.tv_sec*1e3+t.tv_nsec/1e6;}
#define API
#endif
#define INF 30000
#define U 32
#define POP(x) __builtin_popcountll(x)
#define CTZ(x) __builtin_ctzll(x)
#define MAX(a,b) ((a)>(b)?(a):(b))
#define MIN(a,b) ((a)<(b)?(a):(b))

// ───────── 판 ─────────
static u64 RAY[64][8];
static inline u64 flips(u64 P,u64 O,int s){u64 f=0,x,h;
  for(int d=0;d<4;d++){u64 m=RAY[s][d];x=m&~O;x&=-x;if(x&P)f|=(x-1)&m;}
  for(int d=4;d<8;d++){u64 m=RAY[s][d];x=m&~O;if(x){h=1ull<<(63^__builtin_clzll(x));if(h&P)f|=m&(-h<<1);}}
  return f;}
static inline u64 mob(u64 P,u64 O){u64 E=~(P|O),w=O&0x7e7e7e7e7e7e7e7eull,r=0,t;
#define D(op,s,M) t=M&(P op s);t|=M&(t op s);t|=M&(t op s);t|=M&(t op s);t|=M&(t op s);t|=M&(t op s);r|=t op s;
  D(<<,1,w)D(>>,1,w)D(<<,8,O)D(>>,8,O)D(<<,7,w)D(>>,7,w)D(<<,9,w)D(>>,9,w)
  return r&E;}
static inline int final(u64 P,u64 O){int p=POP(P),o=POP(O);return p>o?64-2*o:p<o?2*p-64:0;}   // 빈칸은 이긴 쪽 몫

// ───────── 평가 ─────────
// 판을 46개의 모양(가로세로 줄, 대각선, 변과 X자리, 귀 3x3, 귀 2x5)으로 나누어 표에서 값을 찾아 더한다.
// 표는 tools/train.c가 이 엔진의 자가 대국으로 처음부터 학습한 것이다. 거울로 겹치는 모양은 값을 함께 쓴다
#define NB 11
#define NF 46
#define PH 10
static const unsigned char BASE[NB][11]={{8,8,9,10,11,12,13,14,15},{8,16,17,18,19,20,21,22,23},{8,24,25,26,27,28,29,30,31},{8,0,9,18,27,36,45,54,63},{7,1,10,19,28,37,46,55},{6,2,11,20,29,38,47},{5,3,12,21,30,39},{4,4,13,22,31},
 {10,0,1,2,3,4,5,6,7,9,14},{9,0,1,2,8,9,10,16,17,18},{10,0,1,2,3,4,8,9,10,11,12}};
static const int P3[11]={1,3,9,27,81,243,729,2187,6561,19683,59049};
#define TSZ (4*6561+2187+729+243+81+59049+19683+59049)
#define VS 6
static i16 TAB[2][PH][TSZ];static int CAN[TSZ],NC,OFF[NF],FB[NF];static unsigned char CELLS[NF][10],CN[NF];
typedef i16 vec __attribute__((vector_size(16)));
typedef struct{vec v[VS];}Feat;static Feat DELTA[64];
static int sy(int t,int s){int x=s&7,y=s>>3,a;if(t&4){a=x;x=y;y=a;}if(t&1)x=7-x;if(t&2)y=7-y;return y*8+x;}
static void shapes(void){int off=0,nf=0;NC=0;
  for(int b=0;b<NB;b++){int n=BASE[b][0];u64 seen[8];int ns=0,sz=P3[n],pm[8][10],np=0;
    for(int t=0;t<8;t++){u64 m=0;for(int c=0;c<n;c++)m|=1ull<<sy(t,BASE[b][c+1]);u64 m0=0;for(int c=0;c<n;c++)m0|=1ull<<BASE[b][c+1];
      if(m==m0){for(int c=0;c<n;c++)for(int k=0;k<n;k++)if(BASE[b][k+1]==sy(t,BASE[b][c+1]))pm[np][c]=k;np++;}
      int dup=0;for(int k=0;k<ns;k++)dup|=seen[k]==m;if(dup)continue;seen[ns++]=m;OFF[nf]=off;FB[nf]=b;CN[nf]=n;for(int c=0;c<n;c++){CELLS[nf][c]=sy(t,BASE[b][c+1]);((i16*)&DELTA[CELLS[nf][c]])[nf]=(i16)P3[n-1-c];}nf++;}
    for(int j=0;j<sz;j++){int best=j;for(int q=0;q<np;q++){int r=0;for(int c=0;c<n;c++)r+=j/P3[n-1-c]%3*P3[n-1-pm[q][c]];if(r<best)best=r;}CAN[off+j]=best==j?NC++:CAN[off+best];}
    off+=sz;}}
static void setw(const i16*w){for(int p=0;p<PH;p++){int off=0;for(int b=0;b<NB;b++){int n=BASE[b][0];for(int j=0;j<P3[n];j++){int r=0;for(int k=0;k<n;k++){int c=j/P3[k]%3;r+=(c==0?1:c==1?0:2)*P3[k];}
    i16 v=w[p*NC+CAN[off+j]];TAB[0][p][off+j]=v;TAB[1][p][off+r]=v;}off+=P3[n];}}}
#ifndef TRAIN
#include "weights.h"
static i16 WB[PH*114000];
static void evinit(void){shapes();for(int i=0;i<PH*NC;i++)WB[i]=(i16)((signed char)WHI[i]*256+(unsigned char)WLO[i]);setw(WB);}
#else
static void evinit(void){shapes();}
#endif
static void feats(Feat*f,u64 P,u64 O){i16*a=(i16*)f;for(int i=0;i<VS;i++)f->v[i]=(vec){0};for(int i=0;i<NF;i++){int n=CN[i],r=0;for(int c=0;c<n;c++){int s=CELLS[i][c];r=r*3+(P>>s&1?0:O>>s&1?1:2);}a[i]=(i16)r;}}
// 둔 뒤의 모양 번호. side 0이면 처음에 '둘 사람'이던 쪽이 둔다
static inline void mk(Feat*g,const Feat*f,int s,u64 fl,int side){
  if(side)for(int i=0;i<VS;i++)g->v[i]=f->v[i]-DELTA[s].v[i];else for(int i=0;i<VS;i++)g->v[i]=f->v[i]-2*DELTA[s].v[i];
  while(fl){int c=CTZ(fl);fl&=fl-1;if(side)for(int i=0;i<VS;i++)g->v[i]+=DELTA[c].v[i];else for(int i=0;i<VS;i++)g->v[i]-=DELTA[c].v[i];}}
static u64 nodes;
// 돌 수마다 남는 치우침. 자가 대국 12000판의 결과와 맞춰 잰 값(native.h의 adj)
static const i16 ADJ[65]={0,0,0,0,-180,10,-180,7,-180,-7,-167,-3,-164,-6,-167,-14,-164,-13,-162,-18,-163,-26,-158,-20,-162,-23,-163,-23,-160,-15,-159,-11,-152,-2,-149,4,-150,3,-150,2,-148,6,-145,5,-145,2,-151,-1,-151,0,-150,-1,-149,1,-150,0,-152,-1,-80,15,-80,15,0,0,0};
static inline int phase(int discs){int p=(discs-4)/6;return p>PH-1?PH-1:p<0?0:p;}
static inline int eval(const Feat*f,int side,int discs){const i16*t=TAB[side][phase(discs)];const uint16_t*a=(const uint16_t*)f;int s=ADJ[discs];
  for(int i=0;i<NF;i++)s+=t[OFF[i]+a[i]];return s>63*U?63*U:s<-63*U?-63*U:s;}

// ───────── 치환표 ─────────
typedef struct{u64 k;i16 lo,hi;int8_t d,m,m2,age;}Ent;                                // 16바이트
#define TB 20
static Ent TT[1<<TB];static int age;
static inline u64 key(u64 P,u64 O,u64 salt){u64 h=(P^salt)*0x9E3779B97F4A7C15ull;h^=h>>29;h+=O;h*=0xBF58476D1CE4E5B9ull;h^=h>>32;h*=0x94D049BB133111EBull;return h^h>>31;}
static Ent*look(u64 k){Ent*e=&TT[k&((1<<TB)-2)];if(e->k==k)return e;if(e[1].k==k)return e+1;return 0;}
static void keep(u64 k,int lo,int hi,int d,int m){Ent*e=&TT[k&((1<<TB)-2)];if(e[0].k!=k){if(e[1].k==k)e++;else if(e[0].d+(e[0].age==age?64:0)>e[1].d+(e[1].age==age?64:0))e++;}
  if(e->k==k&&e->d==d){if(lo<e->lo)lo=e->lo;if(hi>e->hi)hi=e->hi;if(lo>hi){lo=MIN(lo,hi);hi=lo;}}
  if(m<0&&e->k==k)m=e->m;e->k=k;e->lo=lo;e->hi=hi;e->d=d;e->m=m;e->age=age;}

static double stopAt;static int halt;static u64 tick;
static inline int over(void){if(halt)return 1;if(++tick>=2048){tick=0;if(stopAt&&now()>stopAt)halt=1;}return halt;}
#define CORNER 0x8100000000000081ull
#define XSQ 0x0042000000004200ull
#define CSQ 0x4281000000008142ull

// ───────── 종반: 정확히 ─────────
static inline int last1(u64 P,u64 O,int s){u64 f=flips(P,O,s);nodes++;if(f)return final(P|f|1ull<<s,O^f);f=flips(O,P,s);if(f)return final(P^f,O|f|1ull<<s);return final(P,O);}
static int last2(u64 P,u64 O,int b,int x,int y,int passed){u64 f;int v,best=-INF;nodes++;
  if((f=flips(P,O,x))){best=-last1(O^f,P|f|1ull<<x,y);if(best>=b)return best;}
  if((f=flips(P,O,y))){v=-last1(O^f,P|f|1ull<<y,x);if(v>best)best=v;}
  if(best==-INF)return passed?final(P,O):-last2(O,P,INF,x,y,1);return best;}
static u64 QUAD[4]={0x0f0f0f0full,0xf0f0f0f0ull,0x0f0f0f0full<<32,0xf0f0f0f0ull<<32};
static int end_small(u64 P,u64 O,int a,int b,int passed){
  u64 E=~(P|O);int n=POP(E),best=-INF;nodes++;if(n==0)return final(P,O);if(n==1)return last1(P,O,CTZ(E));if(n==2)return last2(P,O,b,CTZ(E),CTZ(E&(E-1)),passed);
  u64 odd=0;for(int i=0;i<4;i++)if(POP(E&QUAD[i])&1)odd|=QUAD[i];
  for(int k=0;k<2;k++){u64 e=k?E&~odd:E&odd;while(e){int s=CTZ(e);e&=e-1;u64 f=flips(P,O,s);if(!f)continue;u64 p=P|f|1ull<<s,o=O^f;
      int v=-end_small(o,p,-b,-a,0);if(v>best){best=v;if(v>a)a=v;if(a>=b)return best;}}}
  if(best==-INF){if(passed)return final(P,O);return-end_small(O,P,-b,-a,1);}return best;}
// 뒤집히지 않는 돌을 적게 잡아 센다(모서리에 붙은 귀 이음)
static int stable(u64 P,u64 O){u64 s=0,full=P|O;
  if(!(P&CORNER))return 0;
  static const u64 H=0xfefefefefefefefeull,L=0x7f7f7f7f7f7f7f7full;
  u64 fh=0,fv=0;for(int i=0;i<8;i++){u64 r=0xffull<<8*i,c=0x0101010101010101ull<<i;if((full&r)==r)fh|=r;if((full&c)==c)fv|=c;}
  u64 l=full,rr,d9,d7;u64 e=~full;d9=d7=e;for(int i=0;i<7;i++){d9|=((d9<<9)&H)|((d9>>9)&L);d7|=((d7<<7)&L)|((d7>>7)&H);}d9=~d9;d7=~d7;(void)l;(void)rr;
  u64 prev;s=P&CORNER;do{prev=s;u64 h=((s<<1)&H)|((s>>1)&L)|fh|0x8181818181818181ull,v=s<<8|s>>8|fv|0xff000000000000ffull,
    x9=((s<<9)&H)|((s>>9)&L)|d9|0xff818181818181ffull,x7=((s<<7)&L)|((s>>7)&H)|d7|0xff818181818181ffull;s|=P&h&v&x9&x7;}while(s!=prev);return POP(s);}
static int endgame(u64 P,u64 O,int a,int b,int passed,int root){
  int n=64-POP(P|O);if(n<=6)return end_small(P,O,a,b,passed);
  nodes++;if(over())return 0;u64 M=mob(P,O);
  if(!M){if(passed)return final(P,O);return-endgame(O,P,-b,-a,1,0);}
  if(a>=20&&!root){int mx=64-2*stable(O,P);if(mx<=a)return mx;}
  u64 k=0;Ent*e=0;int tm=-1,a0=a;
  if(n>=8){k=key(P,O,0x5555);e=look(k);if(e&&!root){if(e->lo>=b)return e->lo;if(e->hi<=a)return e->hi;if(e->lo==e->hi)return e->lo;}if(e)tm=e->m;else if(n>=12){Ent*q=look(key(P,O,0));if(q)tm=q->m;}}
  int mv[34],sc[34],c=0;u64 fl[34],m=M,odd=0,E=~(P|O);for(int i=0;i<4;i++)if(POP(E&QUAD[i])&1)odd|=QUAD[i];
  Feat F,G;int use=n>=13;if(use)feats(&F,P,O);
  while(m){int s=CTZ(m);m&=m-1;u64 f=flips(P,O,s),bit=1ull<<s,p=P|f|bit,o=O^f;int v;
    if(f==O){return 64;}
    if(s==tm)v=1<<20;else{u64 om=mob(o,p);v=-(POP(om)+POP(om&CORNER))*(n<10?20:26);if(n<14&&(odd&bit))v+=n<10?30:12;if(bit&CORNER)v+=30;
      if(use){mk(&G,&F,s,f,0);v-=eval(&G,1,65-n)/6;}}
    int i=c++;while(i&&sc[i-1]<v){sc[i]=sc[i-1];mv[i]=mv[i-1];fl[i]=fl[i-1];i--;}sc[i]=v;mv[i]=s;fl[i]=f;}
  int best=-INF,bm=mv[0];
  if(n>=10&&!root)for(int i=0;i<c;i++){Ent*x=look(key(O^fl[i],P|fl[i]|1ull<<mv[i],0x5555));if(x&&-x->hi>=b)return-x->hi;}   // 다음 판이 이미 답을 준다
  for(int i=0;i<c;i++){u64 p=P|fl[i]|1ull<<mv[i],o=O^fl[i];int v;
    if(!i)v=-endgame(o,p,-b,-a,0,0);else{v=-endgame(o,p,-a-1,-a,0,0);if(v>a&&v<b)v=-endgame(o,p,-b,-v,0,0);}
    if(halt)return 0;if(v>best){best=v;bm=mv[i];if(v>a)a=v;if(a>=b)break;}}
  if(n>=8)keep(k,best>a0?best:-64,best<b?best:64,n,bm);
  return best;}

// ───────── 중반 ─────────
#ifndef MPCT
#define MPCT 1.3
#endif
static double mpct=MPCT;static int noMpc;
// 상수는 native.h의 cal로 잰 값(얕은 읽기와 깊은 읽기 차이의 표준편차)
#define SA 0.704
#define SB 0.214
#define SC -0.522
#define SD 5.470
static double sig(int d,int s,int discs){return U*(SA+SB*d+SC*s+SD*discs/64.);}
static int mid(u64 P,u64 O,const Feat*F,int side,int a,int b,int d,int passed){
  int discs=POP(P|O);nodes++;
  if(d<=0)return eval(F,side,discs);
  if(over())return 0;u64 M=mob(P,O);
  if(!M){if(passed)return final(P,O)*U;return-mid(O,P,F,side^1,-b,-a,d,1);}
  Feat G;
  if(d==1){int best=-INF;while(M){int s=CTZ(M);M&=M-1;u64 f=flips(P,O,s);int v;if(f==O)return 64*U;mk(&G,F,s,f,side);nodes++;v=discs==63?final(P|f|1ull<<s,O^f)*U:-eval(&G,side^1,discs+1);if(v>best){best=v;if(v>=b)return v;}}return best;}
  int a0=a,tm=-1,pv=b-a>1;u64 k=0;Ent*e=0;
  if(d>=3){k=key(P,O,0);e=look(k);if(e){tm=e->m;if(e->d==d||e->d>d&&!pv){if(e->lo>=b)return e->lo;if(e->hi<=a)return e->hi;if(e->lo==e->hi)return e->lo;}}}
  // 얕게 읽어 이미 크게 벗어난 갈래는 넘긴다
  if(d>=5&&!pv&&!noMpc&&64-discs>d){int s=d>=9?((d>>1)&~1)-(d>=11?2:2)+(d&1):(d>=7?2:0)+(d&1);if(s<1)s=d&1;double t=mpct*sig(d,s,discs);int e0=eval(F,side,discs);
    int hi=b+(int)t,lo=a-(int)t;noMpc++;
    if(e0>=b-3*U/2&&hi<62*U){int v=mid(P,O,F,side,hi-1,hi,s,0);if(!halt&&v>=hi){noMpc--;return b;}}
    if(e0<=a+3*U/2&&lo>-62*U){int v=mid(P,O,F,side,lo,lo+1,s,0);if(!halt&&v<=lo){noMpc--;return a;}}
    noMpc--;if(halt)return 0;}
  int mv[34],sc[34],c=0;u64 fl[34],m=M;
  while(m){int s=CTZ(m);m&=m-1;u64 f=flips(P,O,s),bit=1ull<<s,p=P|f|bit,o=O^f;int v;if(f==O)return 64*U;
    if(s==tm)v=1<<20;else{u64 om=mob(o,p);v=-(POP(om)+POP(om&CORNER))*(d>3?9:14);if(bit&CORNER)v+=60;else if(bit&XSQ)v-=30;
      if(d>=3){mk(&G,F,s,f,side);v-=eval(&G,side^1,discs+1);}}
    int i=c++;while(i&&sc[i-1]<v){sc[i]=sc[i-1];mv[i]=mv[i-1];fl[i]=fl[i-1];i--;}sc[i]=v;mv[i]=s;fl[i]=f;}
  int best=-INF,bm=mv[0];
  for(int i=0;i<c;i++){u64 p=P|fl[i]|1ull<<mv[i],o=O^fl[i];int v;mk(&G,F,mv[i],fl[i],side);
    if(!i)v=-mid(o,p,&G,side^1,-b,-a,d-1,0);else{v=-mid(o,p,&G,side^1,-a-1,-a,d-1,0);if(v>a&&v<b)v=-mid(o,p,&G,side^1,-b,-a,d-1,0);}
    if(halt)return 0;if(v>best){best=v;bm=mv[i];if(v>a)a=v;if(a>=b)break;}}
  if(d>=3)keep(k,best>a0?best:-INF,best<b?best:INF,d,bm);
  return best;}

// ───────── 바깥에서 부르는 것 ─────────
// 결과: [수의 개수, 끝까지 읽음, 깊이, 노드 수, (칸, 값, 정확함(1 정확, 0 예상, 2 이보다 나쁨), 수순 길이, 수순 60개) × 개수]
#define ROW 64
API int R[4+34*ROW];
API void init(void){static const int dx[8]={1,-1,0,1,-1,1,0,-1},dy[8]={0,1,1,1,0,-1,-1,-1};
  for(int s=0;s<64;s++)for(int d=0;d<8;d++){int x=s%8+dx[d],y=s/8+dy[d];u64 m=0;while(x>=0&&y>=0&&x<8&&y<8){m|=1ull<<(y*8+x);x+=dx[d];y+=dy[d];}RAY[s][d]=m;}
  evinit();}
API void clear(void){for(int i=0;i<1<<TB;i++)TT[i]=(Ent){0};}
API void*result(void){return R;}
API int evalnow(u64 P,u64 O){Feat f;feats(&f,P,O);return eval(&f,0,POP(P|O));}
static int bestmove(u64 P,u64 O,int exact,int depth){ // 치환표의 수. 없으면 가볍게 읽는다
  u64 M=mob(P,O);int n=64-POP(P|O);if(!(M&(M-1)))return CTZ(M);
  if(exact){if(n>=9){Ent*e=look(key(P,O,0x5555));if(e&&e->m>=0&&e->lo==e->hi&&(M>>e->m&1))return e->m;}
    int b=-INF,bm=-1;while(M){int s=CTZ(M);M&=M-1;u64 f=flips(P,O,s);int v=-endgame(O^f,P|f|1ull<<s,-64,b==-INF?64:-b,0,0);if(halt)return-1;if(v>b)b=v,bm=s;}return bm;}
  Ent*e=look(key(P,O,0));if(e&&e->m>=0&&(M>>e->m&1)&&e->lo>-INF&&e->d>=MIN(4,depth))return e->m;
  Feat f,g;feats(&f,P,O);int b=-INF,bm=-1;while(M){int s=CTZ(M);M&=M-1;u64 q=flips(P,O,s);mk(&g,&f,s,q,0);int v=-mid(O^q,P|q|1ull<<s,&g,1,-INF,b==-INF?INF:-b,MIN(5,MAX(1,depth)),0);if(halt)return-1;if(v>b)b=v,bm=s;}return bm;}
static int line(u64 P,u64 O,int*out,int exact,int depth,int max,int ms){int n=0;double sv=stopAt;stopAt=now()+ms;halt=0;
  while(n<max){if(!mob(P,O)){if(!mob(O,P))break;u64 t=P;P=O;O=t;}int m=bestmove(P,O,exact,depth-n);if(m<0)break;u64 f=flips(P,O,m);out[n++]=m;u64 p=P|f|1ull<<m;P=O^f;O=p;}
  halt=0;stopAt=sv;return n;}
// depth 중반 깊이, endAt 빈칸이 이만큼 남으면 끝까지, ms 시간 한도, pvn 수순 길이
// all 0이면 가장 좋은 수만, 1이면 모든 수의 값을 정확히, 2 이상이면 가장 좋은 수보다 그 돌 수 넘게 나쁜 수는 '그보다 나쁨'까지만 확인한다
API int go(u64 P,u64 O,int depth,int endAt,int ms,int all,int pvn,double sel){
  double t0=now();stopAt=ms?t0+ms:0;halt=0;nodes=0;age=(age+1)&63;noMpc=0;mpct=sel;
  u64 M=mob(P,O);int n=0,E=64-POP(P|O);R[0]=R[1]=R[2]=R[3]=0;if(!M)return 0;
  int mv[34],val[34],ex[34];Feat F,G[34];u64 np[34],no[34];feats(&F,P,O);
  while(M){int s=CTZ(M);M&=M-1;u64 f=flips(P,O,s);np[n]=O^f;no[n]=P|f|1ull<<s;mk(&G[n],&F,s,f,0);mv[n]=s;val[n]=E==1?-final(np[n],no[n])*U:-eval(&G[n],1,65-E);ex[n]=0;n++;}
#define SORT for(int i=1;i<n;i++){int j=i;while(j&&val[j-1]<val[j]){int t=mv[j];mv[j]=mv[j-1];mv[j-1]=t;t=val[j];val[j]=val[j-1];val[j-1]=t;t=ex[j];ex[j]=ex[j-1];ex[j-1]=t;Feat g=G[j];G[j]=G[j-1];G[j-1]=g;u64 q=np[j];np[j]=np[j-1];np[j-1]=q;q=no[j];no[j]=no[j-1];no[j-1]=q;j--;}}
  SORT
  int exact=0,done=0,solve=E<=endAt,D=solve?MIN(MAX(depth,1),MAX(1,E-(E>18?2:8))):MIN(depth,E),K=all>1?all:200;if(solve&&E<=10)D=0;
  for(int d=1;d<=D;d++){int nv[34],bd[34],best=-INF,got=0;
    for(int i=0;i<n;i++){int v;bd[i]=0;
      if(!i)v=-mid(np[i],no[i],&G[i],1,-INF,INF,d-1,0);
      else if(all){int lo=MAX(-INF,best-K*U);v=-mid(np[i],no[i],&G[i],1,-lo-1,-lo,d-1,0);if(v>lo)v=-mid(np[i],no[i],&G[i],1,-INF,-lo,d-1,0);else{v=MIN(v,MIN(lo,val[i]));bd[i]=1;}}
      else{v=-mid(np[i],no[i],&G[i],1,-best-1,-best,d-1,0);if(v>best)v=-mid(np[i],no[i],&G[i],1,-INF,-best,d-1,0);else v=MIN(v,best-1);}
      if(halt)break;nv[i]=v;got++;if(v>best)best=v;}
    if(halt){ // 시간이 다 됐어도 더 좋은 수를 이미 찾았으면 그 수를 앞에 세운다
      int k=0;for(int i=1;i<got;i++)if(nv[i]>nv[k])k=i;if(k&&!all){val[k]=MAX(nv[k],val[0]+1);SORT}break;}
    for(int i=0;i<n;i++){val[i]=nv[i];ex[i]=all&&bd[i]?2:0;}done=d;SORT
    if(n==1&&!all&&!solve&&d>=8)break;}
  if(solve){int nv[34],xv[34],best=-65,ok=!halt;if(ms&&now()>stopAt)ok=0;
    for(int i=0;i<n&&ok;i++){int g=MAX(-64,MIN(64,(val[i]+(val[i]>0?U:-U))/(2*U)*2)),v,x=1,full=!i||all;
      if(i){int lo=all?MAX(-64,best-K):best;if(lo>-64||!all){v=-endgame(np[i],no[i],-lo-1,-lo,0,0);if(!halt&&v<=lo){x=v==-64?1:2;full=0;}else full=1;if(!all&&full)g=v;}}
      if(full&&!halt){int a=MAX(-64,g-3),b=MIN(64,g+3);v=-endgame(np[i],no[i],-b,-a,0,0);if(!halt&&v<=a&&a>-64)v=-endgame(np[i],no[i],-a-1,64,0,0);else if(!halt&&v>=b&&b<64)v=-endgame(np[i],no[i],-64,-b+1,0,0);}
      if(halt){ok=0;break;}nv[i]=v;xv[i]=x;if(v>best)best=v;}
    if(ok){exact=1;done=E;for(int i=0;i<n;i++){val[i]=!all&&nv[i]<best?nv[i]*U-1:nv[i]*U;ex[i]=all?xv[i]:nv[i]==best;}SORT}}
  u64 nn=nodes;R[0]=n;R[1]=exact;R[2]=done;R[3]=nn>2000000000?2000000000:(int)nn;
  for(int i=0;i<n;i++){int*r=R+4+i*ROW;r[0]=mv[i];r[1]=val[i];r[2]=ex[i];r[3]=0;if(pvn&&(all?i<8:!i))r[3]=line(np[i],no[i],r+4,exact&&ex[i]==1,done-1,MIN(pvn,60),i?120:400);}
  return n;}
API int solveTo(u64 P,u64 O){stopAt=0;halt=0;return endgame(P,O,-64,64,0,1);}
API int legal_lo(u64 P,u64 O){return(int)mob(P,O);}
API int legal_hi(u64 P,u64 O){return(int)(mob(P,O)>>32);}

#if !defined(__wasm__)&&!defined(TRAIN)
#include "native.h"
#endif
