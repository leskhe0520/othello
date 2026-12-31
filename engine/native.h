// 시험용: 규칙(perft), 정확한 종반(전수 탐색과 비교), FFO 문제, 확률 가지치기 자료
static u64 perft(u64 P,u64 O,int d,int ps){if(!d)return 1;u64 M=mob(P,O),r=0;if(!M){if(ps)return 1;return perft(O,P,d-1,1);}while(M){int s=CTZ(M);M&=M-1;u64 f=flips(P,O,s);r+=perft(O^f,P|f|1ull<<s,d-1,0);}return r;}
static int brute(u64 P,u64 O,int ps){u64 M=mob(P,O);if(!M)return ps?final(P,O):-brute(O,P,1);int b=-99;while(M){int s=CTZ(M);M&=M-1;u64 f=flips(P,O,s);int v=-brute(O^f,P|f|1ull<<s,0);if(v>b)b=v;}return b;}
static u64 rs=88172645463325252ull;static u64 rnd(void){rs^=rs<<13;rs^=rs>>7;return rs^=rs<<17;}
#define SP 0x0000000810000000ull
#define SO 0x0000001008000000ull
static int randpos(int discs,u64*P,u64*O,int good){u64 p=SP,o=SO;while(POP(p|o)<discs){u64 M=mob(p,o);if(!M){if(!mob(o,p))return 0;u64 t=p;p=o;o=t;continue;}int m;
    if(good&&POP(p|o)>8&&rnd()%10){go(p,o,3,0,0,0,0,1.3);m=R[4];}else{int k=rnd()%POP(M);while(k--)M&=M-1;m=CTZ(M);}u64 f=flips(p,o,m),q=p|f|1ull<<m;p=o^f;o=q;}*P=p;*O=o;return mob(p,o)!=0;}
int main(int c,char**v){double t=now();init();fprintf(stderr,"init %.0fms\n",now()-t);
  if(c>1&&!strcmp(v[1],"test")){u64 want[]={1,4,12,56,244,1396,8200,55092,390216,3005288};for(int d=1;d<10;d++){u64 r=perft(SP,SO,d,0);printf("perft %d %llu %s\n",d,(unsigned long long)r,r==want[d]?"ok":"BAD");}
    int bad=0;for(int i=0;i<300;i++){u64 p,o;if(!randpos(64-9,&p,&o,0))continue;int a=brute(p,o,0),b=solveTo(p,o);go(p,o,4,9,0,1,0,1.3);if(a!=b||a*U!=R[5]){bad++;printf("BAD %d %d %d\n",a,b,R[5]);}
      Feat f,g;feats(&f,p,o);u64 M=mob(p,o);int s=CTZ(M);u64 q=flips(p,o,s);mk(&g,&f,s,q,0);int x=eval(&g,1,56),y=evalnow(o^q,p|q|1ull<<s);if(x!=y)printf("feat BAD %d %d\n",x,y);}printf("종반 오류 %d\n",bad);}
  if(c>2&&!strcmp(v[1],"ffo")){char l[200],w[9];int i=0;FILE*f=fopen(v[2],"r");while(fgets(l,200,f)&&i<atoi(v[3])){u64 p=0,o=0;if(strlen(l)<66)continue;for(int k=0;k<64;k++){if(l[k]=='X'||l[k]=='*')p|=1ull<<k;else if(l[k]=='O')o|=1ull<<k;}if(l[65]=='O'){u64 q=p;p=o;o=q;}clear();double t=now();go(p,o,12,40,0,0,60,1.3);printf("#%d 빈칸%d %c%d %+d %.2fs %.1fM 수순%d\n",40+i++,64-POP(p|o),97+R[4]%8,1+R[4]/8,R[5]/U,(now()-t)/1e3,R[3]/1e6,R[7]);}}
  if(c>1&&!strcmp(v[1],"cal")){ // 얕은 읽기와 깊은 읽기의 차이
    for(int i=0;i<atoi(v[2]);i++){u64 p,o;int n=12+rnd()%36;if(!randpos(n,&p,&o,1))continue;Feat F;feats(&F,p,o);int val[13];mpct=9;noMpc=1;stopAt=0;halt=0;for(int d=0;d<=10;d++)val[d]=mid(p,o,&F,0,-INF,INF,d,0);printf("%d",POP(p|o));for(int d=0;d<=10;d++)printf(" %d",val[d]);puts("");}}
  if(c>3&&!strcmp(v[1],"adj")){ // 평가 값과 실제로 둔 결과의 차이를 돌 수마다 모은다: adj <판 수> <씨앗>
    rs^=atoi(v[3])*7919;for(int g=0;g<atoi(v[2]);g++){u64 p=SP,o=SO;int d=4,sd=0,n=0,rn=5+rnd()%5;static int D[64],V[64],Z[64];
      for(;;){u64 M=mob(p,o);if(!M){if(!mob(o,p))break;u64 t=p;p=o;o=t;sd^=1;continue;}int m;D[n]=d;V[n]=evalnow(p,o);Z[n++]=sd;if(d<4+rn){int k=rnd()%POP(M);while(k--)M&=M-1;m=CTZ(M);}else{go(p,o,6,13,0,0,0,1.3);m=R[4];}
        u64 f=flips(p,o,m),q=p|f|1ull<<m;p=o^f;o=q;d++;sd^=1;}
      int f=final(p,o)*(sd?-1:1);for(int i=0;i<n;i++)printf("%d %d %d\n",D[i],V[i],f*(Z[i]?-1:1));}}
  if(c>1&&!strcmp(v[1],"speed")){for(int i=0;i<6;i++){u64 p,o;rs=99+i*7919;randpos(20+i*4,&p,&o,1);clear();for(int d=8;d<=16;d+=2){double t=now();go(p,o,d,0,0,0,0,1.3);printf("%d돌 깊이%d %c%d %.2f %.0fms %.2fM | ",20+i*4,d,97+R[4]%8,1+R[4]/8,R[5]/32.,now()-t,R[3]/1e6);}puts("");}}
}
