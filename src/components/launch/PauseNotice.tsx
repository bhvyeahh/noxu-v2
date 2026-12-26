export function PauseNotice({paused}:{paused:boolean}){
 return paused?<p className="pilot-notice" role="status"><strong>New meetup activity is paused.</strong> You can still browse, manage existing groups, cancel plans and report concerns. Publishing, new join requests and accepting guests are temporarily unavailable.</p>:null;
}
