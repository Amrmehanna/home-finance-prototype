/* Minimal standalone runtime for the Home Finance prototype.
   Renders the <template id="dc-template"> markup with {{holes}}, <sc-if>, <sc-for>,
   and keeps the page in sync with morphdom after every setState. */
(function () {
  'use strict';

  var BOOL_ATTRS = { disabled: 1, checked: 1, hidden: 1, selected: 1, readonly: 1, required: 1, multiple: 1 };
  var EVENT_ATTRS = { onclick: 'click', onchange: 'change', onkeydown: 'keydown', oninput: 'input' };
  var HOLE = /\{\{\s*([^}]*?)\s*\}\}/g;
  var WHOLE = /^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;

  function DCLogic(props) {
    this.props = props || {};
    this.state = {};
  }
  DCLogic.prototype.setState = function (patch) {
    var p = typeof patch === 'function' ? patch(this.state, this.props) : patch;
    if (p) for (var k in p) if (Object.prototype.hasOwnProperty.call(p, k)) this.state[k] = p[k];
    this.__schedule && this.__schedule();
  };
  DCLogic.prototype.forceUpdate = function () { this.__schedule && this.__schedule(); };
  window.DCLogic = DCLogic;

  function literal(expr) {
    if (expr === 'true') return { v: true };
    if (expr === 'false') return { v: false };
    if (expr === 'null') return { v: null };
    if (expr === 'undefined') return { v: undefined };
    if (/^-?\d+(\.\d+)?$/.test(expr)) return { v: Number(expr) };
    var q = expr.match(/^(['"])(.*)\1$/);
    if (q) return { v: q[2] };
    return null;
  }

  function lookup(expr, scope) {
    var lit = literal(expr);
    if (lit) return lit.v;
    var parts = expr.split('.');
    var cur;
    var head = parts[0];
    for (var s = scope; s; s = s.parent) {
      if (Object.prototype.hasOwnProperty.call(s.vars, head)) { cur = s.vars[head]; break; }
    }
    for (var i = 1; i < parts.length; i++) {
      if (cur == null) return undefined;
      cur = cur[parts[i]];
    }
    return cur;
  }

  function interp(text, scope) {
    return text.replace(HOLE, function (_, e) {
      var v = lookup(e, scope);
      return v == null ? '' : String(v);
    });
  }

  function Renderer(component, template, mount) {
    this.c = component;
    this.tpl = template;
    this.mount = mount;
    this.handlers = [];
    this.pending = false;
    var self = this;
    component.__schedule = function () {
      if (self.pending) return;
      self.pending = true;
      Promise.resolve().then(function () { self.pending = false; self.render(); });
    };
    ['click', 'input', 'change', 'keydown'].forEach(function (type) {
      mount.addEventListener(type, function (e) { self.dispatch(type, e); });
    });
  }

  Renderer.prototype.dispatch = function (type, e) {
    var t = e.target;
    var isToggle = t && t.tagName && (t.type === 'checkbox' || t.type === 'radio' || t.tagName === 'SELECT');
    for (var el = t; el && el !== this.mount.parentNode; el = el.parentNode) {
      if (!el.getAttribute) continue;
      var id = el.getAttribute('data-hf');
      if (id == null) continue;
      var h = this.handlers[+id];
      if (!h) continue;
      if (type === 'click' && h.click) h.click(e);
      if (type === 'keydown' && h.keydown) h.keydown(e);
      if (type === 'input' && h.input) h.input(e);
      if (h.change && el === t) {
        if ((type === 'input' && !isToggle) || (type === 'change' && isToggle)) h.change(e);
      }
    }
  };

  Renderer.prototype.build = function (node, scope, out) {
    if (node.nodeType === 3) {
      var txt = node.nodeValue;
      out.push(document.createTextNode(txt.indexOf('{{') < 0 ? txt : interp(txt, scope)));
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    var i;
    if (tag === 'sc-if') {
      var cond = this.attrVal(node.getAttribute('value') || '', scope);
      if (cond) for (i = 0; i < node.childNodes.length; i++) this.build(node.childNodes[i], scope, out);
      return;
    }
    if (tag === 'sc-for') {
      var list = this.attrVal(node.getAttribute('list') || '', scope) || [];
      var as = node.getAttribute('as') || 'item';
      for (var n = 0; n < list.length; n++) {
        var vars = { $index: n };
        vars[as] = list[n];
        var inner = { vars: vars, parent: scope };
        for (i = 0; i < node.childNodes.length; i++) this.build(node.childNodes[i], inner, out);
      }
      return;
    }
    var el = node.namespaceURI && node.namespaceURI !== 'http://www.w3.org/1999/xhtml'
      ? document.createElementNS(node.namespaceURI, tag)
      : document.createElement(tag);
    var evs = null;
    for (i = 0; i < node.attributes.length; i++) {
      var a = node.attributes[i];
      var name = a.name;
      if (name.indexOf('hint-') === 0) continue;
      var raw = a.value;
      if (EVENT_ATTRS[name]) {
        var fn = this.attrVal(raw, scope);
        if (typeof fn === 'function') { evs = evs || {}; evs[EVENT_ATTRS[name]] = fn; }
        continue;
      }
      if (raw.indexOf('{{') < 0) { el.setAttribute(name, raw); continue; }
      var whole = raw.match(WHOLE);
      if (whole) {
        var v = lookup(whole[1], scope);
        if (v == null || typeof v === 'function') continue;
        if (BOOL_ATTRS[name]) { if (v) el.setAttribute(name, ''); continue; }
        el.setAttribute(name, String(v));
      } else {
        el.setAttribute(name, interp(raw, scope));
      }
    }
    if (evs) {
      el.setAttribute('data-hf', String(this.handlers.length));
      this.handlers.push(evs);
    }
    var kids = [];
    var src = tag === 'template' ? node.content : node;
    for (i = 0; i < src.childNodes.length; i++) this.build(src.childNodes[i], scope, kids);
    for (i = 0; i < kids.length; i++) el.appendChild(kids[i]);
    out.push(el);
  };

  Renderer.prototype.attrVal = function (raw, scope) {
    var whole = raw.match(WHOLE);
    if (whole) return lookup(whole[1], scope);
    return interp(raw, scope);
  };

  Renderer.prototype.render = function () {
    var vals = this.c.renderVals() || {};
    this.handlers = [];
    var scope = { vars: vals, parent: null };
    var out = [];
    var kids = this.tpl.content.childNodes;
    for (var i = 0; i < kids.length; i++) this.build(kids[i], scope, out);
    var next = this.mount.cloneNode(false);
    for (i = 0; i < out.length; i++) next.appendChild(out[i]);
    window.morphdom(this.mount, next, {
      onBeforeElUpdated: function (fromEl, toEl) {
        if (fromEl.tagName === 'INPUT') {
          var tp = fromEl.type;
          if ((tp === 'checkbox' || tp === 'radio') && !toEl.hasAttribute('checked')) toEl.checked = fromEl.checked;
          else if (tp !== 'checkbox' && tp !== 'radio' && !toEl.hasAttribute('value')) toEl.value = fromEl.value;
        }
        return !fromEl.isEqualNode(toEl);
      }
    });
  };

  window.mountDC = function (Component, props) {
    var tpl = document.getElementById('dc-template');
    var mount = document.getElementById('app');
    var c = new Component(props || {});
    if (!c.state) c.state = {};
    var r = new Renderer(c, tpl, mount);
    r.render();
    if (typeof c.componentDidMount === 'function') c.componentDidMount();
    return c;
  };
})();
