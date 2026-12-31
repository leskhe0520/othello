// 뒤집히는 돌: 위에서 내려다본 납작한 원기둥(검은 면, 흰 면)을 각도별로 그린다 → 표준출력 RGBA 8비트
// 줄 0: 검은 면, 흰 면. 줄 1~8: 기우는 방향(0°,45°,…)마다 15°~165° 열한 장
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#define N 184
#define R0 70.f
#define S 5
typedef struct{float x,y,z;}V;static V v(float x,float y,float z){V r={x,y,z};return r;}
static float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static V add(V a,V b,float k){return v(a.x+b.x*k,a.y+b.y*k,a.z+b.z*k);}
static V nrm(V a){float l=1/sqrtf(dot(a,a));return v(a.x*l,a.y*l,a.z*l);}
static V n0,u0,w0;                                   // 돌의 축(검은 면 쪽), 가로 두 축
#define H .125f
#define RD .055f
static float sdf(V p){float z=dot(p,n0),x=dot(p,u0),y=dot(p,w0),r=sqrtf(x*x+y*y);float dx=r-(1-RD),dz=fabsf(z)-(H-RD);float a=dx>0?dx:0,b=dz>0?dz:0;float in=dx>dz?dx:dz;return sqrtf(a*a+b*b)+(in<0?in:0)-RD;}
static float sm(float a,float b,float x){x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x);}
static float hash(int x,int y){unsigned h=x*374761393u+y*668265263u;h=(h^h>>13)*1274126177u;return((h^h>>16)&0xffff)/65535.f;}
int main(int c,char**ar){int jade=c>1;static float px[N][N][4];
  for(int row=0;row<9;row++)for(int k=0;k<(row?11:2);k++){float th=row?(k+1)*15*M_PI/180:k*M_PI,ph=(row?row-1:0)*M_PI/4;
    V d=v(cosf(ph),sinf(ph),0);n0=v(sinf(th)*d.x,sinf(th)*d.y,cosf(th));w0=v(-d.y,d.x,0);u0=v(n0.y*w0.z-n0.z*w0.y,n0.z*w0.x-n0.x*w0.z,n0.x*w0.y-n0.y*w0.x);
    for(int y=0;y<N;y++)for(int x=0;x<N;x++){float o[4]={0};for(int j=0;j<S*S;j++){float X=(x+(j%S+.5f)/S-N/2.f)/R0,Y=(y+(j/S+.5f)/S-N/2.f)/R0;
      V p=v(X,Y,1.3f),dir=v(0,0,-1);float t=0;int hit=0;for(int i=0;i<60;i++){V q=add(p,dir,t);float e=sdf(q);if(e<.0008f){hit=1;p=q;break;}t+=e*.95f;if(t>2.7f)break;}
      if(!hit)continue;float e=.002f;V n=nrm(v(sdf(v(p.x+e,p.y,p.z))-sdf(v(p.x-e,p.y,p.z)),sdf(v(p.x,p.y+e,p.z))-sdf(v(p.x,p.y-e,p.z)),sdf(v(p.x,p.y,p.z+e))-sdf(v(p.x,p.y,p.z-e))));
      float lz=dot(p,n0),lx=dot(p,u0),ly=dot(p,w0),r=sqrtf(lx*lx+ly*ly);int black=lz>0;float face=sm(.9f,.99f,fabsf(dot(n,n0)));
      // 면은 가운데가 아주 조금 오목하고, 가장자리에 둥근 턱이 있다
      float dish=face*(-.20f*r+ .55f*(sm(.76f,.81f,r)-sm(.81f,.87f,r)));V rad=add(v(u0.x*lx,u0.y*lx,u0.z*lx),w0,ly);if(r>.001f)n=nrm(add(n,rad,dish/r));
      V L=nrm(v(-.45f,-.62f,.72f)),h=nrm(v(L.x,L.y,L.z+1));float df=dot(n,L);df=df<0?0:df;float sp=dot(n,h);sp=sp<0?0:sp;V rf=v(2*n.z*n.x,2*n.z*n.y,2*n.z*n.z-1);
      float win=sm(.34f,.16f,fabsf(rf.x+.52f))*sm(.30f,.14f,fabsf(rf.y+.66f)),sky=.5f+.5f*n.z,fr=powf(1-(n.z<0?0:n.z),3);
      float gr=(hash((int)((lx+2)*170),(int)((ly+2)*170))-.5f);float A[3];
      float K[3]={.0065f,.007f,.009f},W[3]={.86f,.85f,.80f};if(jade){K[0]=.012f;K[1]=.012f;K[2]=.014f;W[0]=.84f;W[1]=.87f;W[2]=.82f;}
      for(int i=0;i<3;i++){float al=black?K[i]*(1+.9f*gr):W[i]*(1+.025f*gr);if(fabsf(lz)<.012f)al*=.35f;
        A[i]=black?al*(.6f+1.5f*df)+.010f*sky*df+.085f*powf(sp,14)+(jade?.34f:.085f)*win+.05f*fr*(i==2?1.2f:1):al*(.42f+.74f*df)*(.86f+.14f*sky)+(jade?.22f:.05f)*win+.05f*powf(sp,40)-.02f*fr;
        A[i]=A[i]<0?0:A[i]>1?1:A[i];o[i]+=A[i];}o[3]+=1;}
      for(int i=0;i<4;i++)px[y][x][i]=o[i]/(S*S);}
    for(int y=0;y<N;y++)for(int x=0;x<N;x++){unsigned char b[4];float a=px[y][x][3];for(int i=0;i<3;i++)b[i]=(unsigned char)(255*powf(a>0?px[y][x][i]/a:0,1/2.2f)+.5f);b[3]=(unsigned char)(255*a+.5f);fwrite(b,1,4,stdout);}}}
