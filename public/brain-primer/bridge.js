(function () {
  'use strict';
  var context = { sessionId: null, nonce: null };
  var allowed = new Set([
    'primer.initialize', 'primer.focus_region', 'primer.set_layers', 'primer.play_signal',
    'primer.set_camera', 'primer.capture_snapshot', 'primer.reset_scene'
  ]);

  function send(type, payload) {
    if (window.parent === window || !context.sessionId || !context.nonce) return;
    window.parent.postMessage(Object.assign({ type: type, sessionId: context.sessionId, nonce: context.nonce }, payload || {}), window.location.origin);
  }

  function scene() { return window.__BA || null; }
  function resolveRegion(value) {
    if (typeof value !== 'string' || !window.BRAIN || !Array.isArray(window.BRAIN.nodes)) return null;
    var found = window.BRAIN.nodes.find(function (node) { return String(node.id) === value || node.label === value; });
    return found ? found.id : null;
  }
  function ready() {
    if (scene()) send('primer.ready', { capabilities: Array.from(allowed) });
    else window.setTimeout(ready, 120);
  }

  window.addEventListener('message', async function (event) {
    if (event.origin !== window.location.origin || event.source !== window.parent) return;
    var message = event.data;
    if (!message || typeof message !== 'object' || !allowed.has(message.type)) return;
    if (message.type === 'primer.initialize') {
      if (typeof message.sessionId !== 'string' || typeof message.nonce !== 'string') return;
      context = { sessionId: message.sessionId, nonce: message.nonce };
      ready();
      return;
    }
    if (message.sessionId !== context.sessionId || message.nonce !== context.nonce || !scene()) return;
    try {
      if (message.type === 'primer.focus_region') {
        if (typeof message.regionId !== 'string') throw new Error('regionId required');
        var focusId = resolveRegion(message.regionId);
        if (focusId == null) throw new Error('Unknown region');
        scene().focusNode(focusId);
        scene().selectNode(focusId);
      } else if (message.type === 'primer.set_layers') {
        if (!message.layers || typeof message.layers !== 'object') throw new Error('layers required');
        scene().setLayers(message.layers);
      } else if (message.type === 'primer.play_signal') {
        var ids = Array.isArray(message.regionIds) ? message.regionIds.map(resolveRegion).filter(function (id) { return id != null; }).slice(0, 8) : [];
        if (!ids.length) throw new Error('regionIds required');
        ids.forEach(function (id, index) {
          window.setTimeout(function () {
            scene().setHighlight([id], ids.slice(0, index));
            scene().frameNodes([id], 3.2);
            if (index === ids.length - 1) window.setTimeout(function () { send('primer.signal_completed', { regionIds: ids }); }, 700);
          }, index * 900);
        });
      } else if (message.type === 'primer.set_camera') {
        if (message.preset === 'reset' || !message.preset) scene().reset();
      } else if (message.type === 'primer.capture_snapshot') {
        var dataUrl = scene().capturePoster(960, 620, { title: 'My brain model', subtitle: 'An ephemeral quest snapshot' });
        send('primer.snapshot_ready', { requestId: String(message.requestId || ''), dataUrl: dataUrl });
      } else if (message.type === 'primer.reset_scene') {
        scene().clearHighlight(); scene().clearSelect(); scene().reset();
      }
    } catch (error) {
      send('primer.error', { command: message.type, message: error instanceof Error ? error.message : 'Bridge command failed' });
    }
  });

  window.addEventListener('primer:region-selected', function (event) {
    var id = event.detail && event.detail.id;
    if (id) send('primer.region_selected', { regionId: id });
  });
}());
