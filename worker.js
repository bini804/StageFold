'use strict';
importScripts('engine.js');
onmessage=event=>{
  try {postMessage(Stage.solve(event.data));}
  catch(error){postMessage({error:error.message});}
};
