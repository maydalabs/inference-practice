"""Independent numerical checks of each exercise, using the cutoffs in the prompts."""
import unittest
import json
from math import sqrt, ceil
from pathlib import Path
from statistics import mean, stdev
ROOT = Path(__file__).resolve().parents[1] / 'src'
def ci(m, se, k, *prefix):
    return [*prefix, se, m-k*se, m+k*se]

class Bank(unittest.TestCase):
    def test_intervals(self):
        qs = json.loads((ROOT/'ch7.json').read_text())
        e = []
        for x, n, z in [(240, 400, 1.960), (72, 225, 2.576)]:
            p = x/n
            se = sqrt(p*(1-p)/n)
            e.append([p,se,z*se,p-z*se,p+z*se])
        e[1:1]=[[3,1.96*3,115-1.96*3,115+1.96*3],
                [15,2,1.753*2,36-1.753*2,36+1.753*2]]
        e += [[2.4,2.064*2.4,2*2.064*2.4],[10,64,640/20.483,640/3.247]]
        for p, m, z in [(.3,.04,1.96),(.5,.05,1.645)]:
            n=p*(1-p)*(z/m)**2
            e.append([p,m,n,ceil(n)])
        n=(2.576*18/4)**2
        e.append([4,n,ceil(n)])
        self.verify(qs,e)
    def test_differences(self):
        qs=json.loads((ROOT/'ch8.json').read_text())
        diffs=[30-34,40-42,32-38,45-47,39-45]
        pooled=(10*16+8*25)/18
        e=[ci(mean(diffs),stdev(diffs)/sqrt(5),2.776,mean(diffs)),
           ci(1.5,6/4,1.753,1.5),ci(-4,sqrt(64/64+36/36),1.960,-4),
           ci(1.1,sqrt(3.2**2/64+4.5**2/81),2.576,1.1),
           ci(6,sqrt(pooled*(1/11+1/9)),1.734,pooled,6),
           ci(6.5,sqrt(30/10+8/8),2.145,6.5)]
        for x,n,y,m,z in [(180,240,120,200,1.96),(56,160,63,150,1.645)]:
            p,q=x/n,y/m
            e.append(ci(p-q,sqrt(p*(1-p)/n+q*(1-q)/m),z,p-q))
        self.verify(qs,e)
    def test_hypotheses(self):
        reject,keep='Reject H₀','Fail to reject H₀'
        e=[['μ < 500',12/8,-3/1.5,reject],['μ ≠ 80',20/10,3.6/2,2*(1-.9641),keep],
           ['μ > 10',15,4/4,2.2,reject],['μ ≠ 120',10/5,2.064,4/2,keep],
           ['p > 0.50',220/400,sqrt(.25/400),.05/.025,reject],
           [68/400,sqrt(.16/400),-.03/.02,1-.9332,keep],
           [20,36,16,20*36/16,reject],['σ² ≠ 16',15,15*6.4/16,reject],
           ['Type I','Type II',.18,1-.18]]
        self.verify(json.loads((ROOT/'ch9.json').read_text()),e)
    def verify(self,qs,expected):
        self.assertEqual(len(qs),len(expected))
        for q,row in zip(qs,expected):
            self.assertEqual(len(q['fields']),len(row))
            for field,val in zip(q['fields'],row):
                if isinstance(val,str):
                    self.assertEqual(field[1],val)
                else:
                    self.assertAlmostEqual(field[1],val,delta=min(field[2],.00001),msg=q['id'])
if __name__=='__main__':
    unittest.main()
