import json
import threading
import unittest
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from kiosk import Leaderboard,make_server
class BoardTests(unittest.TestCase):
    def test_sort_limit(self):
        board=Leaderboard()
        for n in range(30):
            board.add(dict(mode="duo",score=n,hits=24,paired=12))
        self.assertEqual([x["score"] for x in board.read()],list(range(29,9,-1)))
    def test_bad_scores(self):
        board=Leaderboard()
        for x in (dict(mode="duo",score=True,hits=24,paired=12),dict(mode="duo",score=5,hits=1,paired=12),dict(mode="other",score=5,hits=1,paired=0)):
            with self.assertRaises(ValueError):board.add(x)
        self.assertEqual(board.read(),[])
    def test_snapshot_isolation(self):
        board=Leaderboard()
        source=dict(mode="duo",score=5,hits=2,paired=1)
        snapshot=board.add(source)
        source["score"]=100
        snapshot[0]["score"]=200
        board.read()[0]["score"]=300
        self.assertEqual(board.read()[0]["score"],5)
    def test_http(self):
        server=make_server(0)
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        url=f"http://127.0.0.1:{server.server_port}"
        try:
            self.assertEqual(json.load(urlopen(url+"/api/leaderboard")),[])
            request=Request(url+"/api/leaderboard",data=json.dumps(dict(mode="solo",score=900,hits=16,paired=7)).encode(),headers={"Content-Type":"application/json"})
            with urlopen(request) as response: self.assertEqual(response.status,201)
            self.assertEqual(json.load(urlopen(url+"/api/leaderboard"))[0]["score"],900)
            with self.assertRaises(HTTPError) as denied: urlopen(url+"/kiosk.py")
            denied.exception.close()
            for asset,mime in (("/","text/html"),("/app.js","text/javascript"),("/engine.js","text/javascript"),("/style.css","text/css")):
                with urlopen(url+asset,timeout=3) as response:
                    self.assertEqual(response.status,200)
                    self.assertEqual(response.headers.get_content_type(),mime)
                    self.assertGreater(len(response.read()),0)
        finally:
            server.shutdown();server.server_close();thread.join()
if __name__=="__main__": unittest.main()
