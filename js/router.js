/*
 * Clean-URL router for the jQuery Mobile multi-page app.
 *
 * jQuery Mobile identifies embedded pages by hash fragment (e.g. "#now-playing").
 * This layer turns off JQM's own hash/history handling and drives the History API
 * directly, so the address bar shows "/now-playing" instead of "/#now-playing".
 *
 * The in-app detail page (#item-detail) is addressed as "/detail/{type}/{id}" so its
 * URL matches the standalone detail page (detail/index.html) served on refresh/share.
 *
 * Loaded AFTER jquery.js but BEFORE jquery.mobile.js so the mobileinit config
 * below runs before jQuery Mobile initializes.
 */
(function () {
	var inited = false; // guards one-time initial routing
	var suppress = false; // true while we trigger a changePage ourselves (skip the push)
	var pendingDetail = null; // {type, id} set by a click right before #item-detail opens

	// Parse the current (or given) path into a route descriptor.
	//   "/"                  -> { pageId: "main" }
	//   "/now-playing"       -> { pageId: "now-playing" }
	//   "/detail/movie/123"  -> { pageId: "item-detail", type: "movie", id: "123" }
	function parseRoute(pathname) {
		var seg = (pathname || window.location.pathname || "/")
			.replace(/^\/+|\/+$/g, "")
			.split("/");
		if (seg[0] === "detail" && (seg[1] === "movie" || seg[1] === "tv") && seg[2]) {
			return { pageId: "item-detail", type: seg[1], id: decodeURIComponent(seg[2]) };
		}
		var s = seg[0] || "main";
		if (!/^[a-z0-9-]+$/i.test(s)) {
			s = "main";
		}
		return { pageId: s };
	}

	function toPath(id) {
		return id === "main" ? "/" : "/" + id;
	}

	function detailPath(type, id) {
		return "/detail/" + type + "/" + encodeURIComponent(id);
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

	function replaceState(state, url) {
		try {
			window.history.replaceState(state, "", url);
		} catch (e) {}
	}

	function pushState(state, url) {
		try {
			window.history.pushState(state, "", url);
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

	// Render the embedded detail page for a given type/id (reuses app globals).
	function renderDetail(type, id) {
		try {
			if (type === "tv" && typeof runDetailTvShowData === "function") {
				runDetailTvShowData(id);
			} else if (type === "movie" && typeof runDetailMovieData === "function") {
				runDetailMovieData(id);
			}
		} catch (e) {}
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

		var route = parseRoute();

		// Deep link / refresh onto the embedded detail page.
		if (route.pageId === "item-detail" && route.type && route.id) {
			replaceState(route, detailPath(route.type, route.id));
			setActive("item-detail");
			if (currentId !== "item-detail") {
				changeSuppressed("item-detail");
			}
			renderDetail(route.type, route.id);
			return;
		}

		var target = exists(route.pageId) ? route.pageId : "main";
		replaceState({ pageId: target }, toPath(target));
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

		// A movie/TV item was just opened -> use its "/detail/{type}/{id}" URL.
		if (id === "item-detail" && pendingDetail) {
			var d = pendingDetail;
			pendingDetail = null;
			pushState({ pageId: "item-detail", type: d.type, id: d.id }, detailPath(d.type, d.id));
			setActive("item-detail");
			return;
		}

		pushState({ pageId: id }, toPath(id));
		setActive(id);
	}

	function onPopState(e) {
		var route = e.state && e.state.pageId ? e.state : parseRoute();

		if (route.pageId === "item-detail" && route.type && route.id) {
			changeSuppressed("item-detail"); // URL already updated by the browser
			renderDetail(route.type, route.id);
			setActive("item-detail");
			return;
		}

		var id = exists(route.pageId) ? route.pageId : "main";
		changeSuppressed(id);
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
		// Tell the router which item is about to open, so #item-detail becomes
		// "/detail/{type}/{id}". Call this right before the page transition.
		setDetail: function (type, id) {
			if ((type === "movie" || type === "tv") && id != null && id !== "") {
				pendingDetail = { type: type, id: String(id) };
			}
		},
		// True when the given page id is the one currently shown in the URL.
		isPage: function (id) {
			return parseRoute().pageId === id;
		},
		currentPage: function () {
			return parseRoute().pageId;
		}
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
