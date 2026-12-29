/* Planning Mode add-on: load after chart.js and pv4.js */
(function(){
 var css=function(n){return getComputedStyle(document.documentElement).getPropertyValue(n).trim();};
 if(window.Chart){Chart.register({id:'calmTheme',beforeUpdate:function(ch){
  var o=ch.options,l=o.plugins&&o.plugins.legend;
  if(l&&l.labels)l.labels.color=css('--text');
  Object.keys(o.scales||{}).forEach(function(k){var s=o.scales[k];if(s.ticks)s.ticks.color=css('--muted');if(s.grid)s.grid.color=css('--border');});
 }});
 Object.values(Chart.instances||{}).forEach(function(c){c.update();});}
 if(!window.dismissToast)window.dismissToast=function(){document.querySelectorAll('.alarm-toast').forEach(function(t){t.style.display='none';});};
})();
