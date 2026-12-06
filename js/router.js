/*
 * Clean-URL router for the jQuery Mobile multi-page app.
 *
 * jQuery Mobile identifies embedded pages by hash fragment (e.g. "#now-playing").
 * This layer turns off JQM's own hash/history handling and drives the History API
 * directly, so the address bar shows "/now-playing" instead of "/#now-playing".
 *
 * Loaded AFTER jquery.js but BEFORE jquery.mobile.js so the mobileinit config
 * below runs before jQuery Mobile initializes.
 */
(function () {
	var inited = false; // guards one-time initial routing
	var suppress = false; // true while we trigger a changePage ourselves (skip the push)

	// Current page slug derived from the path. "/" -> "main".
	function slug() {
		var s = (window.location.pathname || "/").replace(/^\/+|\/+$/g, "");
		s = s.split("/")[0];
		if (s === "" || !/^[a-z0-9-]+$/i.test(s)) {
			return "main";
		}
		return s;
	}

	function toPath(id) {
		return id === "main" ? "/" : "/" + id;
	}

	function exists(id) {
		if (!/^[a-z0-9-]+$/i.test(id)) {
			return false;
		}
		var el = document.getElementById(id);
		return !!el && el.getAttribute("data-role") === "page";
	}

	function activeId() {
		try {
			return $.mobile.activePage.attr("id");
		} catch (e) {
			return null;
		}
	}

	function replace(id) {
		try {
			window.history.replaceState({ pageId: id }, "", toPath(id));
		} catch (e) {}
	}

	function push(id) {
		try {
			window.history.pushState({ pageId: id }, "", toPath(id));
		} catch (e) {}
	}

	// Highlight the matching side-menu entry (covers back/forward too).
	function setActive(id) {
		var href = "#" + id;
		$("#side-menu li").removeClass("active");
		$("#side-menu ul li.menu-item a[href]").each(function () {
			if ($(this).attr("href") === href) {
				$(this).parent().addClass("active");
			}
		});
	}

	// Navigate to a page without touching history (used by popstate / initial load).
	function changeSuppressed(id) {
		suppress = true;
		$.mobile.changePage($("#" + id), { transition: "none", changeHash: false });
	}

	function doInitialRoute(currentId) {
		if (inited) {
			return;
		}
		inited = true;

		var target = slug();
		if (!exists(target)) {
			target = "main";
		}

		replace(target);
		setActive(target);

		if (target !== currentId) {
			changeSuppressed(target);
		}
	}

	function onPageChange(e, data) {
		if (!data || !data.toPage || typeof data.toPage === "string") {
			return;
		}
		var id = data.toPage.attr("id");
		if (!id) {
			return;
		}

		// First change = initial page load.
		if (!inited) {
			doInitialRoute(id);
			return;
		}

		// A change we triggered (popstate / initial): sync UI, don't push.
		if (suppress) {
			suppress = false;
			setActive(id);
			return;
		}

		push(id);
		setActive(id);
	}

	function onPopState(e) {
		var id = (e.state && e.state.pageId) || slug();
		if (!exists(id)) {
			id = "main";
		}
		changeSuppressed(id); // URL is already updated by the browser
		setActive(id);
	}

	// Public API for programmatic navigation from app code.
	window.AppRouter = {
		// Navigate to a page id and push a clean URL (onPageChange does the push).
		go: function (id) {
			if (!exists(id)) {
				id = "main";
			}
			$.mobile.changePage($("#" + id), { transition: "none", changeHash: false });
		},
		// True when the given page id is the one currently shown in the URL.
		isPage: function (id) {
			return slug() === id;
		},
		currentPage: slug
	};

	// Configure jQuery Mobile before it initializes.
	$(document).on("mobileinit", function () {
		$.mobile.hashListeningEnabled = false; // ignore hashchange events
		$.mobile.pushStateEnabled = false; // we manage history ourselves
		$.mobile.linkBindingEnabled = true; // keep intercepting link clicks
		if ($.mobile.changePage && $.mobile.changePage.defaults) {
			$.mobile.changePage.defaults.changeHash = false; // never write the hash
		}
	});

	// Sync history on every page transition.
	$(document).on("pagechange", onPageChange);
	window.addEventListener("popstate", onPopState);

	// Safety net: if the initial pagechange never fired, route on window load.
	$(window).on("load", function () {
		doInitialRoute(activeId());
	});
})();
