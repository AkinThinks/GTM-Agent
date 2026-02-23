(function() {
  'use strict';

  // Read tenant ID from script tag
  var scripts = document.getElementsByTagName('script');
  var currentScript = scripts[scripts.length - 1];
  var tenantId = currentScript.getAttribute('data-tenant');
  if (!tenantId) return;

  var TRACK_URL = currentScript.getAttribute('data-url') || 'https://app.salesparrot.com/api/inbound/track';

  // Generate or retrieve anonymous visitor ID
  var STORAGE_KEY = 'sp_visitor_id';
  var visitorId = localStorage.getItem(STORAGE_KEY);
  if (!visitorId) {
    visitorId = 'sp_' + Math.random().toString(36).substr(2, 9) + Date.now().toString(36);
    localStorage.setItem(STORAGE_KEY, visitorId);
  }

  // Send tracking event (non-blocking)
  function track(event, data) {
    var payload = JSON.stringify({
      tenantId: tenantId,
      visitorId: visitorId,
      event: event,
      data: data || {}
    });

    // Use sendBeacon for non-blocking, fall back to fetch
    if (navigator.sendBeacon) {
      navigator.sendBeacon(TRACK_URL, new Blob([payload], { type: 'application/json' }));
    } else {
      fetch(TRACK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true
      }).catch(function() {});
    }
  }

  // Track pageview
  function trackPageview() {
    track('pageview', {
      url: window.location.href,
      title: document.title,
      referrer: document.referrer,
      utm: parseUtm()
    });
  }

  // Parse UTM parameters
  function parseUtm() {
    var params = new URLSearchParams(window.location.search);
    var utm = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function(key) {
      var val = params.get(key);
      if (val) utm[key] = val;
    });
    return Object.keys(utm).length > 0 ? utm : undefined;
  }

  // Capture form submissions
  function setupFormCapture() {
    document.addEventListener('submit', function(e) {
      var form = e.target;
      if (!form || form.tagName !== 'FORM') return;

      var formData = {};
      var inputs = form.querySelectorAll('input, select, textarea');
      for (var i = 0; i < inputs.length; i++) {
        var input = inputs[i];
        var name = input.name || input.id;
        if (name && input.type !== 'password' && input.type !== 'hidden') {
          formData[name] = input.value;
        }
      }

      track('form_submit', {
        url: window.location.href,
        formData: formData
      });
    }, true);
  }

  // Public API
  window.SalesParrot = {
    identify: function(email, data) {
      track('identify', Object.assign({ email: email }, data || {}));
    },
    track: function(event, data) {
      track(event, data);
    }
  };

  // Initialize
  trackPageview();
  setupFormCapture();

  // Track SPA navigation (pushState/replaceState)
  var originalPushState = history.pushState;
  history.pushState = function() {
    originalPushState.apply(this, arguments);
    trackPageview();
  };
  var originalReplaceState = history.replaceState;
  history.replaceState = function() {
    originalReplaceState.apply(this, arguments);
    trackPageview();
  };
  window.addEventListener('popstate', trackPageview);
})();
