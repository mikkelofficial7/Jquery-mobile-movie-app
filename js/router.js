/*
 * Clean-URL router for the jQuery Mobile multi-page app.
 *
 * jQuery Mobile identifies embedded pages by hash fragment (e.g. "#now-playing").
 * This layer turns off JQM's own hash/history handling and drives the History API
 * directly, so the address bar shows "/now-playing" instead of "/#now-playing".
 *
 * "Data" pages carry an id in the URL so they match the standalone/shareable pages:
 *   #item-detail          -> /detail/{movie|tv}/{id}
 *   #item-cast            -> /detail/cast/{id}
 *   #item-all-review      -> /review/{movie|tv}/{id}
 *   #item-review-detail   -> /review-detail/{review_id}
 *
 * Loaded AFTER jquery.js but BEFORE jquery.mobile.js so the mobileinit config
 * below runs before jQuery Mobile initializes.
 */
(function () {
	var inited = false; // guards one-time initial routing
	var suppress = false; // true while we trigger a changePage ourselves (skip the push)
	var pending = null; // {pageId, type, id} set by a click right before a data page opens

	// Parse the current (or given) path into a route descriptor.
	//   "/"                    -> { pageId: "main" }
	//   "/now-playing"         -> { pageId: "now-playing" }
	//   "/detail/movie/123"    -> { pageId: "item-detail", type: "movie", id: "123" }
	//   "/detail/cast/55"      -> { pageId: "item-cast", type: "cast", id: "55" }
	//   "/review/tv/99"        -> { pageId: "item-all-review", type: "tv", id: "99" }
	function parseRoute(pathname) {
		var seg = (pathname || window.location.pathname || "/")
			.replace(/^\/+|\/+$/g, "")
			.split("/");

		if (seg[0] === "detail" && (seg[1] === "movie" || seg[1] === "tv") && seg[2]) {
			return { pageId: "item-detail", type: seg[1], id: decodeURIComponent(seg[2]) };
		}
		if (seg[0] === "detail" && seg[1] === "cast" && seg[2]) {
			return { pageId: "item-cast", type: "cast", id: decodeURIComponent(seg[2]) };
		}
		if (seg[0] === "review" && (seg[1] === "movie" || seg[1] === "tv") && seg[2]) {
			return { pageId: "item-all-review", type: seg[1], id: decodeURIComponent(seg[2]) };
		}
		if (seg[0] === "review-detail" && seg[1]) {
			return { pageId: "item-review-detail", id: decodeURIComponent(seg[1]) };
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

	// Build the URL for a route descriptor (data pages get their id-bearing path).
	function routePath(route) {
		switch (route.pageId) {
			case "item-detail":
				return "/detail/" + route.type + "/" + encodeURIComponent(route.id);
			case "item-cast":
				return "/detail/cast/" + encodeURIComponent(route.id);
			case "item-all-review":
				return "/review/" + route.type + "/" + encodeURIComponent(route.id);
			case "item-review-detail":
				return "/review-detail/" + encodeURIComponent(route.id);
			default:
				return toPath(route.pageId);
		}
	}

	// A route that carries an id and renders dynamic content.
	function isDataRoute(route) {
		return (
			(route.pageId === "item-detail" ||
				route.pageId === "item-cast" ||
				route.pageId === "item-all-review" ||
				route.pageId === "item-review-detail") &&
			!!route.id
		);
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

	// Re-render a data page from its route (used by back/forward and deep links).
	function renderRoute(route) {
		var run = function () {
			try {
				if (route.pageId === "item-detail") {
					if (route.type === "tv" && typeof runDetailTvShowData === "function") {
						runDetailTvShowData(route.id);
					} else if (typeof runDetailMovieData === "function") {
						runDetailMovieData(route.id);
					}
				} else if (route.pageId === "item-cast") {
					if (typeof runDetailCastData === "function") {
						runDetailCastData(route.id);
					}
				} else if (route.pageId === "item-all-review") {
					renderReview(route.type, route.id);
				} else if (route.pageId === "item-review-detail") {
					if (typeof runReviewDetail === "function") {
						runReviewDetail(route.id);
					}
				}
			} catch (e) {}
		};

		// Ensure API keys are loaded before any decryptString() call fires.
		if (typeof loadEnvKeys === "function") {
			loadEnvKeys().then(run);
		} else {
			run();
		}
	}

	function renderReview(type, id) {
		if (typeof runReviewList !== "function") {
			return;
		}
		window.currentPageReview = 1;
		$("#btn-load-more-all-review").attr("data-ref", type).attr("data-slug", id);
		$("#review-list").html("");
		$("#load-more-all-review").removeClass("hidden");
		if (typeof openReviewHeader === "function") {
			openReviewHeader(id, type); // hero: banner, poster, title, release, genre, rating, overview
		}
		runReviewList(id, type, "#review-list", 1, 50, 250, true, function () {});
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

		// Deep link / refresh onto a data page.
		if (isDataRoute(route)) {
			replaceState(route, routePath(route));
			setActive(route.pageId);
			if (route.pageId !== currentId) {
				changeSuppressed(route.pageId);
			}
			renderRoute(route);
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

		// A data item was just opened -> use its id-bearing URL.
		if (pending && pending.pageId === id) {
			var p = pending;
			pending = null;
			pushState(p, routePath(p));
			setActive(id);
			return;
		}

		pushState({ pageId: id }, toPath(id));
		setActive(id);
	}

	function onPopState(e) {
		var route = e.state && e.state.pageId ? e.state : parseRoute();

		if (isDataRoute(route)) {
			changeSuppressed(route.pageId); // URL already updated by the browser
			renderRoute(route);
			setActive(route.pageId);
			return;
		}

		var id = exists(route.pageId) ? route.pageId : "main";
		changeSuppressed(id);
		setActive(id);
	}

	function setPending(pageId, type, id) {
		if (id != null && id !== "") {
			pending = { pageId: pageId, type: type, id: String(id) };
		}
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
		// Tell the router which data item is about to open, so the embedded page
		// gets its id-bearing URL. Call right before the page transition.
		setDetail: function (type, id) {
			if (type === "movie" || type === "tv") {
				setPending("item-detail", type, id);
			}
		},
		setCast: function (id) {
			setPending("item-cast", "cast", id);
		},
		setReview: function (type, id) {
			if (type === "movie" || type === "tv") {
				setPending("item-all-review", type, id);
			}
		},
		setReviewDetail: function (reviewId) {
			setPending("item-review-detail", null, reviewId);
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
