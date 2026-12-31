// 평가 표를 처음부터 학습한다. gcc -O3 -march=native -w -DTRAIN -o train tools/train.c && ./train <단계당 판 수> <바퀴> engine/weights.h
// 끝에서부터 거꾸로: 마지막 단계는 끝까지 읽은 값으로, 그 앞 단계는 이미 배운 다음 단계까지 읽은 값으로 배운다
#include "../engine/othello.c"
#include <sys/mman.h>
#include <sys/wait.h>
#include <unistd.h>
#include <math.h>
typedef struct{u64 P,O;float y;}Rec;static u64 rs;static u64 rnd(void){rs^=rs<<13;rs^=rs>>7;return rs^=rs<<17;}
static i16 W[PH*114000];static float w[114000];static int cnt[114000];
static int have=0;
static int choose(u64 P,u64 O,u64 M,int discs){int n=POP(M);if(n==1)return CTZ(M);int r=rnd()%100;if(discs<10+(int)(rnd()%8)||r<9){int k=rnd()%n;while(k--)M&=M-1;return CTZ(M);}
  Feat f,g;if(have)feats(&f,P,O);int b=-1<<30,bm=0;while(M){int s=CTZ(M);M&=M-1;u64 q=flips(P,O,s);int v;u64 p=P|q|1ull<<s,o=O^q;
    if(have){mk(&g,&f,s,q,0);v=(discs%3?-eval(&g,1,discs+1):-mid(o,p,&g,1,-INF,INF,1,0))+(int)(rnd()%97);}
    else{u64 m=mob(o,p);v=-POP(m)*8-POP(m&CORNER)*50+(1ull<<s&CORNER?80:0)-(1ull<<s&XSQ?40:0)+rnd()%30;}
    if(v>b){b=v;bm=s;}}return bm;}
static long gen(Rec*out,long N,int ph,u64 seed){rs=seed;long n=0;int lo=4+ph*6,hi=lo+5+(ph==9);while(n<N){u64 P=0x810000000ull,O=0x1008000000ull;int d=4;
    while(d<=hi){u64 M=mob(P,O);if(!M){if(!mob(O,P))break;u64 t=P;P=O;O=t;continue;}if(d>=lo&&d<64&&n<N&&(ph>1||rnd()%2)){out[n].P=P;out[n++].O=O;}int m=choose(P,O,M,d);u64 q=flips(P,O,m),p=P|q|1ull<<m;P=O^q;O=p;d++;}}return n;}
static void label(Rec*r,long n,int ph){stopAt=0;noMpc=1;for(long i=0;i<n;i++){int d=POP(r[i].P|r[i].O),E=64-d;halt=0;if(ph>=8||E<=11){r[i].y=endgame(r[i].P,r[i].O,-64,64,0,1);continue;}
    int k=(4+(ph+1)*6)-d;if(k<3)k=3;if(ph<5&&k<4)k=4;Feat F;feats(&F,r[i].P,r[i].O);r[i].y=mid(r[i].P,r[i].O,&F,0,-INF,INF,k,0)/32.f;}}
int main(int c,char**v){long N0=atol(v[1]),N=N0;int R=atoi(v[2]);init();fprintf(stderr,"값 %d개 x %d단계\n",NC,PH);Rec*r=mmap(0,sizeof(Rec)*N,3,MAP_SHARED|MAP_ANONYMOUS,-1,0);
  int*ix=malloc(4l*NF*N);
  for(int round=0;round<R;round++){N=round?N0:N0/4;static i16 play[2][PH][TSZ];if(have)memcpy(play,TAB,sizeof TAB);
    for(int ph=PH-1;ph>=0;ph--){double t=now();for(int k=0;k<2;k++)if(!fork()){long a=k*(N/2),n=N/2;static i16 cur[2][PH][TSZ];memcpy(cur,TAB,sizeof TAB);if(have)memcpy(TAB,play,sizeof TAB);gen(r+a,n,ph,88172645463325252ull*(ph*2+k+1)+round*7919+1);memcpy(TAB,cur,sizeof TAB);clear();label(r+a,n,ph);_exit(0);}
      while(wait(0)>0);double t1=now();memset(cnt,0,sizeof cnt);for(long i=0;i<N;i++){Feat f;feats(&f,r[i].P,r[i].O);uint16_t*a=(uint16_t*)&f;for(int k=0;k<NF;k++){int id=CAN[OFF[k]+a[k]];ix[i*NF+k]=id;if(i<N-N/20)cnt[id]++;}}
      if(ph==PH-1||!w[0])memset(w,0,sizeof w);long T=N-N/20;const int EP=14;for(int ep=0;ep<EP;ep++){float lr=(ep<6?.5f:ep<10?.2f:.07f)/NF;for(long z=0;z<T;z++){long i=(z*7368787l+ep*101)%T;int*a=ix+i*NF;float e=r[i].y;for(int k=0;k<NF;k++)e-=w[a[k]];e*=lr;for(int k=0;k<NF;k++)w[a[k]]+=e;}}
      double se=0,s0=0;for(long i=0;i<N;i++){if(i<T)continue;float e=r[i].y;s0+=e*e;for(int k=0;k<NF;k++){int id=ix[i*NF+k];e-=w[id]*cnt[id]/(cnt[id]+3.f);}se+=e*e;}
      for(int j=0;j<NC;j++){float x=w[j]*cnt[j]/(cnt[j]+3.f)*32;x=x>32000?32000:x<-32000?-32000:x;W[ph*NC+j]=(i16)lrintf(x);}
      setw(W);fprintf(stderr,"바퀴 %d 단계 %d  오차 %.2f (원래 %.2f)  %.0f+%.0f초\n",round,ph,sqrt(se/(N-T)),sqrt(s0/(N-T)),(t1-t)/1e3,(now()-t1)/1e3);}
    have=1;
    FILE*f=fopen(v[3],"w");fprintf(f,"// tools/train.c가 만든 평가 표. 단계 %d x 값 %d. 낮은 바이트와 높은 바이트를 나누어 담는다(압축이 잘 된다)\n",PH,NC);
    for(int h=0;h<2;h++){fprintf(f,"static const char %s[%d]=\"",h?"WHI":"WLO",PH*NC+1);for(int i=0;i<PH*NC;i++){int b=h?(W[i]-(uint8_t)W[i])>>8&255:W[i]&255;fprintf(f,"\\%03o",b);}fprintf(f,"\";\n");}fclose(f);}}
