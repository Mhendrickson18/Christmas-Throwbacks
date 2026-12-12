// Local, offscreen WebKit WebView test. Requires macOS SDK with the WebView API.
#import <WebKit/WebKit.h>
#import <AppKit/AppKit.h>
static void drain(double seconds) {
  [[NSRunLoop mainRunLoop] runUntilDate:[NSDate dateWithTimeIntervalSinceNow:seconds]];
}
static NSString *js(WebView *view,NSString *s) {
  return [view stringByEvaluatingJavaScriptFromString:s] ?: @"";
}
int main(int argc,char**argv){
@autoreleasepool{
  if(argc<4)return 2;
  [NSApplication sharedApplication];
  NSRect rect=NSMakeRect(0,0,atoi(argv[1]),atoi(argv[2]));
  WebView *view=[[WebView alloc] initWithFrame:rect frameName:@"Heirloom" groupName:nil];
  NSString *html=[NSString stringWithContentsOfFile:@"Christmas-Throwbacks.html" encoding:NSUTF8StringEncoding error:nil];
  if(!html)return 3;
  NSString *fixture=@"<script>window.qaErrors=[];addEventListener('error',e=>qaErrors.push([e.message,e.lineno]));addEventListener('unhandledrejection',e=>qaErrors.push(String(e.reason)));const qaData=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>qaData.get(k)??null,setItem:(k,v)=>qaData.set(k,String(v)),removeItem:k=>qaData.delete(k),clear:()=>qaData.clear()}})</script>";
  NSString *setup=NSProcessInfo.processInfo.environment[@"REVIEW_SETUP"];
  if(setup)fixture=[fixture stringByAppendingFormat:@"<script>%@</script>",setup];
  NSRange head=[html rangeOfString:@"<head>"];
  if(head.location==NSNotFound)return 4;
  html=[html stringByReplacingCharactersInRange:head withString:[@"<head>" stringByAppendingString:fixture]];
  [[view mainFrame] loadHTMLString:html baseURL:nil];
  drain(.8);
  if(argc>4){NSLog(@"ACTION %@",js(view,@(argv[4])));drain(argc>5?atof(argv[5]):.6);}
  NSLog(@"DOM %@",js(view,@"JSON.stringify([navigator.userAgent,qaErrors,innerWidth,innerHeight,document.body.scrollWidth,document.body.scrollHeight,document.getElementById('episode')?.innerText,window.db?.pick?.id,document.getElementById('notice')?.innerText,document.getElementById('world')?.getBoundingClientRect()])"));
  if(argc>6){
    NSString *result=js(view,@(argv[6]));
    printf("%s\n", result.UTF8String);
    NSLog(@"RESULT %@",result);
  }
  NSBitmapImageRep* rep=[view bitmapImageRepForCachingDisplayInRect:rect];
  [view cacheDisplayInRect:rect toBitmapImageRep:rep];
  NSData* png=[rep representationUsingType:NSBitmapImageFileTypePNG properties:@{}];
  BOOL saved=[png writeToFile:@(argv[3]) atomically:YES];
  [view close];
  return saved?0:5;
}
}
