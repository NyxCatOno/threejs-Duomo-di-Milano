"""Local, two-view photographic study. All output is in arbitrary camera coordinates."""
from pathlib import Path
import cv2 as cv
import numpy as np
from itertools import combinations
import json

cv.setNumThreads(2)
cv.setRNGSeed(1386)
folder=Path('tmp/sift')
folder.mkdir(exist_ok=True)
study=Path('research/photogrammetry')
study.mkdir(exist_ok=True)
# 35 mm equivalent, EXIF. Values for the M50 and 5D are estimated from lens/sensor.
optics={'facade':27,'W82753733':28,'W82753732':67,'Door':27,'W124726369':38.4,'W118095528':24,'W137647363':82,'W83929557':272}
def load(name):
    filename=folder/(name+'.npz')
    if not filename.exists():
        raw=cv.imread('references/'+name+'.jpg',cv.IMREAD_GRAYSCALE)
        scale=2500/max(raw.shape)
        image=cv.resize(raw,None,fx=scale,fy=scale,interpolation=cv.INTER_AREA)
        detect=cv.SIFT_create(nfeatures=16400,contrastThreshold=0.021)
        keypoints,des=detect.detectAndCompute(image,None)
        pos=np.asarray([k.pt for k in keypoints])
        des=np.sqrt(des/np.maximum(des.sum(axis=1,keepdims=True),1e-6))
        np.savez(filename,pos=pos,desc=des,shape=image.shape)
        cv.imwrite(str(folder/(name+'.jpg')),image)
    z=np.load(filename)
    h,w=z['shape']; f=max(w,h)*optics[name]/36.
    return z['pos'],z['desc'],np.array([[f,0,w/2],[0,f,h/2],[0,0,1.]])
def mutual(a,b):
    matcher=cv.FlannBasedMatcher(dict(algorithm=1,trees=5),dict(checks=80))
    def pairs(p,q):
        return {(m.queryIdx,m.trainIdx) for m,n in matcher.knnMatch(p,q,k=2) if m.distance<n.distance*0.75}
    forward=pairs(a,b)
    reverse=pairs(b,a)
    return sorted((i,j) for i,j in forward if (j,i) in reverse)
def analyze(a,b):
    p,d,k=features[a]
    q,e,l=features[b]
    indices=mutual(d,e)
    if len(indices)<15:
        print(a,b,len(indices),'insufficient matches')
        return
    i,j=np.array(indices).T
    x=p[i]; y=q[j]
    def norm(points,K):
        return (points-K[:2,2])/K[0,0]
    u,v=norm(x,k),norm(y,l)
    limit=1.8/np.mean([k[0,0],l[0,0]])
    E,inliers=cv.findEssentialMat(u,v,np.eye(3),method=cv.USAC_MAGSAC,threshold=limit,prob=.999,maxIters=9000)
    if E is None:return
    n,R,t,mask=cv.recoverPose(E,u,v,np.eye(3),mask=inliers.copy())
    A=k@np.eye(3,4);B=l@np.column_stack((R,t))
    X=cv.triangulatePoints(A,B,x.T,y.T)
    X/=X[3]
    def err(M,observed):
        z=M@X
        return np.linalg.norm((z[:2]/z[2]).T-observed,axis=1)
    residual=np.maximum(err(A,x),err(B,y))
    raysA=X[:3]; raysB=raysA+R.T@t
    angle=np.degrees(np.arccos(np.clip((raysA*raysB).sum(axis=0)/(np.linalg.norm(raysA,axis=0)*np.linalg.norm(raysB,axis=0)),-1,1)))
    valid=(mask[:,0]>0)&(residual<1.5)&(angle>2)&(angle<80)
    H,hom=cv.findHomography(x,y,cv.USAC_MAGSAC,3.0)
    keep=int(valid.sum())
    print(a,b,len(indices),'good',keep,'homog',int(hom.sum()),'angle',round(float(np.median(angle[valid])),1) if keep else '-')
    if keep<20:return
    data=dict(names=[a,b],A=A.tolist(),B=B.tolist(),mutual=len(indices),planar=int(hom.sum()),count=keep,medAngle=float(np.median(angle[valid])),rms=float(np.sqrt(np.mean(residual[valid]**2))),tracks=np.column_stack([x[valid],y[valid],X[:3,valid].T,residual[valid],angle[valid],hom[valid]]).round(5).tolist())
    (folder/(a+'-'+b+'.json')).write_text(json.dumps(data))
    return data
if __name__=='__main__':
    features={name:load(name) for name in optics}
    results=[]
    for a,b in combinations(optics,2):
        if (a in ['facade','W82753733'] and b not in ['W82753733','W82753732','W124726369']) or (a=='W82753732' and b=='W118095528'):continue
        row=analyze(a,b)
        if row:results.append(row)
    (folder/'pairs.json').write_text(json.dumps(results))


def verify_triplet(rows):
    # Lock the wider-baseline pair. Leave one feature in five out of the
    # camera fit. Points are still selected on the third view's observability.
    def pair(second):
        return next(i for i in rows if i['names']==['Door',second])
    first=pair('W124726369')
    second=pair('W118095528')
    def by_location(data):
        return {tuple(t[:2]):t for t in sorted(data['tracks'],key=lambda t:-t[7])}
    a,b=by_location(first),by_location(second)
    names=['Door','W124726369','W118095528']
    shape={name:np.load(folder/(name+'.npz'))['shape'].tolist() for name in names}
    keys=sorted(set(a)&set(b))
    points=np.asarray([a[key] for key in keys])
    xyz=points[:,4:7].copy()
    uv=np.asarray([b[key][2:4] for key in keys])
    train=np.arange(len(keys))%5!=0
    h,w=shape[names[2]]; f=max(w,h)*optics[names[2]]/36
    K=np.array([[f,0,w/2],[0,f,h/2],[0,0,1.]])
    cv.setRNGSeed(1337)
    valid,r,t,consensus=cv.solvePnPRansac(xyz[train],uv[train],K,None,iterationsCount=2500,reprojectionError=4,confidence=.999)
    if not valid:raise RuntimeError('Insufficient correspondences for the third camera')
    keep=np.flatnonzero(train)[consensus[:,0]]
    r,t=cv.solvePnPRefineLM(xyz[keep],uv[keep],K,None,r,t)
    prediction=cv.projectPoints(xyz,r,t,K,None)[0][:,0]
    error=np.linalg.norm(prediction-uv,axis=1)
    depth=(xyz@cv.Rodrigues(r)[0].T+t.reshape(1,3))[:,2]
    reliable=(error<4)&(depth>0)
    result=dict(names=names,shape=shape,total=len(keys),fit=int(train.sum()),
        holdout=int((~train).sum()),holdoutMedianPx=round(float(np.median(error[~train])),3),
        holdoutP95Px=round(float(np.percentile(error[~train],95)),3),accepted=int(reliable.sum()),
        A=first['A'],B=first['B'],C=(K@np.column_stack([cv.Rodrigues(r)[0],t])).tolist(),
        columns=['u1','v1','u2','v2','u3','v3','x','y','z','error3px','heldOut','accepted'],
        tracks=np.column_stack((points[:,:4],uv,xyz,error,~train,reliable)).round(5).tolist())
    (study/'door.json').write_text(json.dumps(result,indent=2))
    origin=cv.imread(str(folder/'Door.jpg'),cv.IMREAD_GRAYSCALE)
    with (study/'door.ply').open('w') as out:
        print('ply\nformat ascii 1.0\ncomment scale unknown. Camera 1 at origin. See door.json and credits.txt',file=out)
        print('element vertex',result['accepted'],file=out)
        print('property float x\nproperty float y\nproperty float z\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nend_header',file=out)
        for row in result['tracks']:
            if row[-1]:
                shade=int(origin[int(row[1]),int(row[0])])
                print(*row[6:9],shade,shade,shade,file=out)
    out=[]
    for p in rows:
        out.append({k:v for k,v in p.items() if k!='tracks'})
    (study/'cameras.json').write_text(json.dumps(out,indent=2))
    print({k:v for k,v in result.items() if k not in ('A','B','C','tracks')})
if __name__=='__main__':
    verify_triplet(results)
