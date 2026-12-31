"""Loopback-only, anonymous session leaderboard for Relay Orbit event booths."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
import json

ROOT=Path(__file__).resolve().parent
ASSETS={"/":"index.html","/index.html":"index.html","/app.js":"app.js","/engine.js":"engine.js","/style.css":"style.css"}
TYPES={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"}
class Leaderboard:
    def __init__(self):
        self.lock=Lock()
        self.entries=[]
    def add(self,item):
        if not isinstance(item,dict) or set(item)!={"mode","score","hits","paired"}:
            raise ValueError("Invalid fields")
        if item["mode"] not in ("duo","solo"):
            raise ValueError("Invalid mode")
        for key,maximum in (("score",7000),("hits",24),("paired",12)):
            if type(item[key]) is not int or not 0<=item[key]<=maximum:
                raise ValueError("Invalid value")
        if item["paired"]*2>item["hits"]:
            raise ValueError("Impossible paired count")
        with self.lock:
            self.entries.append(dict(item))
            self.entries=sorted(self.entries,key=lambda entry:(entry["score"],entry["paired"],entry["hits"]),reverse=True)[:20]
            snapshot=[dict(entry) for entry in self.entries]
        return snapshot
    def read(self):
        with self.lock:
            snapshot=[dict(entry) for entry in self.entries]
        return snapshot
class Handler(BaseHTTPRequestHandler):
    def reply(self,status,body,kind="application/json"):
        self.send_response(status)
        self.send_header("Content-Type",kind)
        self.send_header("Content-Length",str(len(body)))
        self.send_header("Cache-Control","no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.end_headers()
        self.wfile.write(body)
    def do_GET(self):
        if self.path=="/api/leaderboard":
            self.reply(200,json.dumps(self.server.board.read()).encode());return
        filename=ASSETS.get(self.path)
        if filename is None:
            self.reply(404,b'{"error":"Not found"}');return
        path=ROOT/filename
        self.reply(200,path.read_bytes(),TYPES[path.suffix])
    def do_POST(self):
        if self.path!="/api/leaderboard":
            self.reply(404,b'{"error":"Not found"}');return
        try:
            length=int(self.headers.get("Content-Length","-1"))
            if not 0<length<=512 or self.headers.get_content_type()!="application/json":
                raise ValueError("Invalid request")
            if self.headers.get("Origin") not in (None,f"http://{self.headers.get('Host')}"):
                raise ValueError("Cross-origin request")
            item=json.loads(self.rfile.read(length))
            self.reply(201,json.dumps(self.server.board.add(item)).encode())
        except (ValueError,UnicodeError):
            self.reply(400,b'{"error":"Invalid score"}')
def make_server(port=8080):
    kiosk_server=ThreadingHTTPServer(("127.0.0.1",port),Handler)
    kiosk_server.board=Leaderboard()
    return kiosk_server
if __name__=="__main__":
    with make_server() as server:
        print("Relay Orbit kiosk: http://127.0.0.1:8080")
        server.serve_forever()
