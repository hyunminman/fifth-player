import unittest,json, tempfile
from pathlib import Path
from unittest.mock import patch
import build as m
class Test(unittest.TestCase):
 def setUp(self):
  self.data=m.validate(json.loads(m.CACHE.read_text()))
  q={'slug':m.SLUG}
  self.h={'question':q,'entities':[{'id':k,'name':v['aliases'][0]} for k,v in m.CAT.items()],'points':[dict(rank=i+1,entity_id=k,week_start=w['date'],model_id=None) for w in self.data['weeks'] for i,k in enumerate(w['rows'])]}
  self.r=dict(question=q,week_start=self.data['weeks'][-1]['date'],responses=[dict(model_id=i,status=s,entities=[dict(name='Valheim'),dict(name='발레이름')])for i,s in [('x','ok'),('y','failed'),('z','ok')]])
 def test_aggregate(self):
  d=m.unpack(self.h,self.r)
  self.assertEqual(d['weeks'],self.data['weeks'])
  self.assertEqual(d['mentions'],{'valheim':2})
 def test_hybrid(self):
  for p in self.h['points']:p['model_id']='test'
  d=m.unpack(self.h,self.r,self.data)
  self.assertEqual(d['origin'],'hybrid')
  self.r['week_start']='2027-03-28'
  with self.assertRaises(ValueError):m.unpack(self.h,self.r,self.data)
 def test_partial(self):
  self.h['points'].pop(0)
  with self.assertRaises(ValueError):m.unpack(self.h,self.r,self.data)
 def test_missing(self):
  d,msg=m.refresh(self.data,None,True)
  self.assertIs(d,self.data)
  self.assertTrue(msg)
 def test_network(self):
  with patch.object(m,'get',side_effect=TimeoutError):
   d,msg=m.refresh(self.data,'test',True)
   self.assertIs(d,self.data)
   self.assertTrue(msg)
 def test_reject_bad_mentions(self):
  for bad in [{},{'farm':True},{'farm':7},{'missing':1},{'farm':0}]:
   with self.assertRaises(ValueError):m.validate({**self.data,'origin':'hybrid','mentions':bad})
 def test_failed_model(self):
  for response in self.r['responses']:response['status']='failed'
  with patch.object(m,'get',side_effect=[self.r,self.h]):
   d,msg=m.refresh(self.data,'fixture',True)
   self.assertIs(d,self.data)
   self.assertIn('이전 자료',msg)
 def test_summary(self):
  if self.data['weeks'][-1]['date']!='2026-12-27':self.skipTest('week-specific example')
  with tempfile.TemporaryDirectory() as folder:
   root=Path(folder)
   m.write(self.data,dest=root)
   s=(root/'index.html').read_text()
   self.assertIn('6주 중 6주는 4명에서 5명이 될 때',s)
   self.assertIn('5명째가 오면 선택지가 5개 줄어요',s)
   self.assertIn('출처 GenRank.com',s)
 def test_output(self):
  with tempfile.TemporaryDirectory() as folder,patch.object(m,'get',side_effect=[self.r,self.h]):
   d,msg=m.refresh(self.data,'never-ship-this-token',True)
   self.assertFalse(msg)
   root=Path(folder)
   m.write(d,dest=root)
   files=list(root.glob('*.html'))
   self.assertEqual(len(files),9)
   for f in files:
    s=f.read_text()
    self.assertNotIn('@@',s)
    self.assertIn('출처 GenRank.com',s)
    self.assertNotIn('never-ship-this-token',s)
if __name__=='__main__':unittest.main()
