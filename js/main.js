let isLocalEnv = false;
var availableLanguage = [];
var listReviewMovieData = [];
var listReviewTvShowData = [];
const castGender = ["Not Set", "Female", "Male", "Non Binary"];

function getDefaultCastImage(gender) {
	if (gender === 1) return defaultActressImage;
	if (gender === 2) return defaultActorImage;
	return defaultActorImage;
}

// Sets the 400px-wide cast banner (and its blurred-edge duplicate) to the given
// profile image, falling back to a gender default when there's no file_path.
function setCastBanner(filePath, gender) {
	const imageUrl = filePath ? baseImageLoad + filePath : getDefaultCastImage(gender);
	document.getElementById("cast-banner").src = imageUrl;
	document.getElementById("cast-banner-blur").src = imageUrl;
}

const scrollAmount = 320;

var currentPageUpcoming = 1;
var currentPageTopRated = 1;
var currentPagePopular = 1;
var currentPageNowPlaying = 1;
var currentPageSearch = 1;
var currentPageSearchActor = 1;
var currentPageGenreSearch= 1;
var tv_currentPageNowPlaying = 1;
var tv_currentPagePopular = 1;
var tv_currentPageTopRated = 1;
var currentPageReview = 1;
let bannerAutoCycleInterval = null;

// Cycles #item-banner through the given backdrop images every 3s, forever,
// starting after startIndex. Restarting (e.g. on manual thumbnail click or a
// fresh detail page load) always clears the previous interval first so they
// never stack up.
function startBannerAutoCycle(images, startIndex = 0) {
	clearInterval(bannerAutoCycleInterval);
	bannerAutoCycleInterval = null;

	if (!images || images.length < 2) {
		return;
	}

	let index = startIndex;
	bannerAutoCycleInterval = setInterval(() => {
		index = (index + 1) % images.length;
		const path = images[index].file_path;
		const imageUrl = path ? baseBackdropLoad + path : defaultMovieImage;
		$("#item-banner").attr("src", imageUrl);
	}, 3000);
}

// Stop the cycle whenever the user navigates away from the detail page.
$(document).on("pagebeforechange", function () {
	clearInterval(bannerAutoCycleInterval);
	bannerAutoCycleInterval = null;
});

// On the standalone detail page (detail/index.html) router.js is not loaded, so
// provide a no-op AppRouter so shared handlers in this file stay safe there.
if (!window.AppRouter) {
	window.AppRouter = {
		go: function () {},
		setDetail: function () {},
		setCast: function () {},
		setReview: function () {},
		isPage: function () { return false; },
		currentPage: function () { return "main"; }
	};
}

document.addEventListener("DOMContentLoaded", function () {
	const baseUrl = window.location.origin;
	isLocalEnv = !baseUrl.includes("vercel.app");
});

$(document).ready(function() {	

	loadEnvKeys().then(() => {
		autoScroll("item-movie-trending-today")
		autoScroll("item-tv-trending-today")
		autoScroll("item-cast-trending-today")
		autoScroll("item-reviews-trending-today")

		runAllLanguageProvided()
		runMovieTrendingTodayList()
		runTvTrendingTodayList()
		runCastTrendingTodayList()
		runMovieGenreList()
		runTvGenreList()

		runDetailMovieData()
		runDetailTvShowData()
		runDetailCastData()
		runReviewList()

		$(document).on("click", "#today-trending-movie", function () {
			AppRouter.go("now-playing");
		});

		$(document).on("click", "#today-trending-tv", function () {
			AppRouter.go("tv-main");
		});

		runUpcomingList(currentPageUpcoming);

		$(document).on("click", "#btn-load-more-upcoming", function () {
			currentPageUpcoming += 1;
			runUpcomingList(currentPageUpcoming);
		});

		runTopRatedList(currentPageTopRated);

		$(document).on("click", "#btn-load-more-top-rated", function () {
			currentPageTopRated += 1;
			runTopRatedList(currentPageTopRated);
		});
		
		runPopularList(currentPagePopular);

		$(document).on("click", "#btn-load-more-popular", function () {
			currentPagePopular += 1;
			runPopularList(currentPagePopular);
		});

		runNowPlayingList(currentPageNowPlaying);

		$(document).on("click", "#btn-load-more-main", function () {
			currentPageNowPlaying += 1;
			runNowPlayingList(currentPageNowPlaying);
		});


		runTvShowNowPlayingList(tv_currentPageNowPlaying);

		$(document).on("click", "#btn-load-more-tv-main", function () {
			tv_currentPageNowPlaying += 1;
			runTvShowNowPlayingList(tv_currentPageNowPlaying);
		});

		runTvShowPopularList(tv_currentPagePopular);

		$(document).on("click", "#btn-load-more-tv-popular", function () {
			tv_currentPagePopular += 1;
			runTvShowPopularList(tv_currentPagePopular);
		});

		runTvShowTopRatedList(tv_currentPageTopRated);

		$(document).on("click", "#btn-load-more-tv-top-rated", function () {
			tv_currentPageTopRated += 1;
			runTvShowTopRatedList(tv_currentPageTopRated);
		});

		// MOVIE AND TV SHOW DETAIL PART

		$(document).on("click", ".list-tv-movie", function () {
			var currentActiveDetailId = $(this).attr("data-slug");
			var currentActiveDetailDisplayType = $(this).attr("data-ref");

			if (currentActiveDetailDisplayType == "tv") {
				AppRouter.setDetail("tv", currentActiveDetailId);
				runDetailTvShowData(currentActiveDetailId)
			} else if (currentActiveDetailDisplayType == "movie") {
				AppRouter.setDetail("movie", currentActiveDetailId);
				runDetailMovieData(currentActiveDetailId);
			}

			// Open the detail page from the top
			setTimeout(function () { window.scrollTo(0, 0); }, 0);
		});

		// REVIEW PAGE: "See Detail" button beside the movie/TV title
		$(document).on("click", "#btn-review-see-detail", function () {
			var id = $("#btn-load-more-all-review").attr("data-slug");
			var displayType = $("#btn-load-more-all-review").attr("data-ref");

			if (!id || !displayType) {
				return;
			}

			if (displayType == "tv") {
				AppRouter.setDetail("tv", id);
				runDetailTvShowData(id);
			} else if (displayType == "movie") {
				AppRouter.setDetail("movie", id);
				runDetailMovieData(id);
			}

			AppRouter.go("item-detail");
			setTimeout(function () { window.scrollTo(0, 0); }, 0);
		});

		// CAST DETAIL PART

		$(document).on("click", ".list-cast", function () {
			var currentActiveDetailId = $(this).attr("data-slug");
			AppRouter.setCast(currentActiveDetailId);
			runDetailCastData(currentActiveDetailId);
		});

		// Review card click -> reviewer's review detail page (that one review, full text)
		$(document).on("click", ".list-review-card", function () {
			var reviewId = $(this).attr("data-review-id");
			if (!reviewId) {
				return;
			}

			AppRouter.setReviewDetail(reviewId);
			runReviewDetail(reviewId);
			AppRouter.go("item-review-detail");
		});

		// TOTAL SEASONS chip bar -> load that season's episode list
		$(document).on("click", ".item-season-chip", function () {
			var tvId = $(this).attr("data-tv-id");
			var seasonNumber = $(this).attr("data-season-number");

			$(".item-season-chip")
				.removeClass("item-season-chip-active bg-[#f7c942] text-black")
				.addClass("bg-[#363636] text-yellow-400 hover:bg-[#2a2a2a]");
			$(this)
				.removeClass("bg-[#363636] text-yellow-400 hover:bg-[#2a2a2a]")
				.addClass("item-season-chip-active bg-[#f7c942] text-black");

			runSeasonEpisodes(tvId, seasonNumber);
		});

		// Season episodes "Load More" -> load ALL episodes into the same list,
		// which becomes an inner vertically-scrollable area (no separate popup).
		$(document).on("click", "#btn-load-more-season-episode", function () {
			$("#season-episode-list")
				.html("")
				.addClass("max-h-[480px] overflow-y-auto pr-1");

			const fallbackStillUrl = getFallbackStillUrl(currentSeasonEpisodes);
			currentSeasonEpisodes.forEach(episode => {
				createEpisodeItem(episode, fallbackStillUrl, "#season-episode-list");
			});

			$("#load-more-season-episode").addClass("hidden");
		});

		// SCROLL TO TOP + fade the header while scrolling (opacity down to 0.3)
		$(window).on("scroll", function () {
			const st = $(window).scrollTop();

			if (st > 300) {
				$("#btn-scroll-top").removeClass("hidden");
			} else {
				$("#btn-scroll-top").addClass("hidden");
			}

			// Opaque at the top, fading to a minimum opacity of 0.3 as you scroll.
			$(".app-header").css("opacity", Math.max(0.3, 1 - st / 300));
		});

		$(document).on("click", "#btn-scroll-top", function () {
			window.scrollTo({ top: 0, behavior: "smooth" });
		});

		// SHARE CURRENT PAGE (detail / cast / review): copy the URL to clipboard
		$(document).on("click", ".btn-share", function () {
			const shareUrl = window.location.href;

			navigator.clipboard.writeText(shareUrl)
				.then(() => showSnackBar(2500, "Link copied successfully!", "#00b120"))
				.catch(() => showSnackBar(2500, "Failed to copy link!", "#fc0404"));
		});

		// LOAD MORE REVIEW
		$(document).on("click", ".btn-review-home", function () {
			currentPageReview = 1;

			var id = $(this).attr("data-slug");
			var displayType = $(this).attr("data-ref");

			AppRouter.setReview(displayType, id);
			openReviewHeader(id, displayType);

			$("#review-list").html("");
			$("#load-more-all-review").removeClass("hidden");
			runReviewList(id, displayType, "#review-list", currentPageReview, 50, 250, true, (listReview) => {})
		});

		$(document).on("click", "#btn-load-more-review", function () {
			currentPageReview = 1;

			var id = $(this).attr("data-slug");
			var displayType = $(this).attr("data-ref");

			AppRouter.setReview(displayType, id);
			openReviewHeader(id, displayType);

			$("#review-list").html("");
			$("#load-more-all-review").removeClass("hidden");
			runReviewList(id, displayType, "#review-list", currentPageReview, 50, 250, true, (listReview) => {})
		});

		$(document).on("click", "#btn-load-more-all-review", function () {
			currentPageReview += 1;
			var id = $(this).attr("data-slug");
			var displayType = $(this).attr("data-ref");

			runReviewList(id, displayType, "#review-list", currentPageReview, 50, 250, true, (listReview) => {
				if (listReview.length < 1) {
					$("#load-more-all-review").addClass("hidden");
				} else {
					$("#load-more-all-review").removeClass("hidden");
				}
			})
		});

		$(document).on("click", ".review-read-more", function (e) {
			e.stopPropagation(); // don't also trigger the review card's own click-through

			const $clickedSpan = $(this);
			const $parentParagraph = $clickedSpan.closest('p');

			const $fullText = $(this).siblings('.review-full-text');
			$parentParagraph.text($fullText.text());
		});

		// Toggle search
		const toggle = document.getElementById('toggle');
		const dot = toggle.querySelector('.dot');
		let searchKeyword = "";
		let isToggleOn = false;

		$(document).on("click", ".btn-search", function () {
			currentPageSearch = 1;
			searchKeyword = "";
			$("#movieListSearch").html('');

			let totalMovieFound = [];
			let totalTvFound = [];

			searchKeyword = $("#et-search").val();

			if (!isToggleOn) {
				if (searchKeyword != "") {
					runSearchList(currentPageSearch, searchKeyword, totalMovieFound, totalTvFound)
				} else {
					const loadMoreSection = document.getElementById('load-more-section-search');
					loadMoreSection.classList.add('hidden');

					showSnackBar(2500, "Keyword cannot be empty!", "#fc0404")
				}
			} else {
				if (searchKeyword != "") {
					const requestBody = {
						contents: [{
							parts: [{ text: templateGeminiSearch+searchKeyword }]
						}],
						generationConfig: {
							maxOutputTokens: maxGeminiOutputToken
						}
					};

					runGeminiSearch(requestBody, "text", "gemini-2.0-flash")
				} else {
					const loadMoreSection = document.getElementById('load-more-section-search');
					loadMoreSection.classList.add('hidden');

					showSnackBar(2500, "Keyword cannot be empty!", "#fc0404")
				}
			}
		});

		$(document).on("click", "#btn-load-more-search", function () {
			currentPageSearch += 1;

			let totalMovieFound = [];
			let totalTvFound = [];

			if (searchKeyword != "") {
				runSearchList(currentPageSearch, searchKeyword, totalMovieFound, totalTvFound)
			} else {
				const loadMoreSection = document.getElementById('load-more-section-search');
				loadMoreSection.classList.add('hidden');

				showSnackBar(2500, "Keyword cannot be empty!", "#fc0404")
			}
		});

		// SEARCH ACTOR (same as Search, but plain text search only — no Ask AI toggle)
		let searchActorKeyword = "";

		$(document).on("click", ".btn-search-actor", function () {
			currentPageSearchActor = 1;
			searchActorKeyword = $("#et-search-actor").val();

			if (searchActorKeyword != "") {
				runSearchActorList(currentPageSearchActor, searchActorKeyword);
			} else {
				document.getElementById('load-more-section-search-actor').classList.add('hidden');
				showSnackBar(2500, "Keyword cannot be empty!", "#fc0404");
			}
		});

		$(document).on("keydown", "#et-search-actor", function (e) {
			if (e.key === "Enter") {
				e.preventDefault();
				$(".btn-search-actor").trigger("click");
			}
		});

		$(document).on("click", "#btn-load-more-search-actor", function () {
			currentPageSearchActor += 1;

			if (searchActorKeyword != "") {
				runSearchActorList(currentPageSearchActor, searchActorKeyword);
			} else {
				document.getElementById('load-more-section-search-actor').classList.add('hidden');
				showSnackBar(2500, "Keyword cannot be empty!", "#fc0404");
			}
		});

		document.getElementById("et-search").placeholder = "Search your title here...";
  		document.getElementById("et-search").setAttribute("maxlength", 200);
		document.getElementById("powered-by").innerHTML = `Powered by ${AiModel}`;

		toggle.addEventListener('click', () => {
			if (isToggleOn) {
				isToggleOn = false;
				const areaImageDropZone = document.getElementById('parent-drop-zone');
				areaImageDropZone.classList.add('hidden');

				const areaOr = document.getElementById('parent-or');
				areaOr.classList.add('hidden');

				const areaApiKey = document.getElementById('input-api-key');
				areaApiKey.classList.add('hidden');

				toggle.classList.remove('bg-[#f7c942]');
				toggle.classList.add('bg-[#85702D]');
				toggle.classList.toggle(isToggleOn);
				dot.style.transform = 'translateX(0)';

				const newValue = document.getElementById("et-search").value.replace(/[\r\n]+/g, " ");
				document.getElementById("et-search").value = newValue;

				$(".btn-search").text("Search");
				document.getElementById("et-search").placeholder = "Search your title here...";
				document.getElementById("et-search").rows = 1;
			} else {
				isToggleOn = true;
				const areaImageDropZone = document.getElementById('parent-drop-zone');
				areaImageDropZone.classList.remove('hidden');

				const areaOr = document.getElementById('parent-or');
				areaOr.classList.remove('hidden');

				const areaApiKey = document.getElementById('input-api-key');
				areaApiKey.classList.remove('hidden');

				toggle.classList.remove('bg-[#85702D]');
				toggle.classList.add('bg-[#f7c942]');
				toggle.classList.toggle(isToggleOn);
				dot.style.transform = 'translateX(20px)';

				$(".btn-search").text("Ask AI");
				document.getElementById("et-search").placeholder = "Describe specifically your movie/tv show detail, AI will recommend you a title";
				document.getElementById("et-search").rows = 3;
			}
		});

		document.getElementById("et-search").addEventListener('keydown', function(e) {
			if (e.key === 'Enter') {
				e.preventDefault();

				if (!isToggleOn) {
					$(".btn-search").trigger("click"); // Submit on Enter (plain search only)
				}
			}
		});
	});

	// Tooltip API Key for Gemini AI
	const tooltip = $("#tooltip-apikey");

	// Desktop hover
	$("#info-about-apikey").hover(
		function () {
		tooltip.removeClass("hidden");
		},
		function () {
		tooltip.addClass("hidden");
		}
	);

	// Mobile click toggle
	$("#info-about-apikey").on("click", function (e) {
		e.stopPropagation();
		tooltip.toggleClass("hidden");
	});

	// Click outside to close
	$(document).on("click", function () {
		tooltip.addClass("hidden");
	});
});

async function runGeminiSearch(requestBody, modelType = "text", modelName = "gemini-2.0-flash") {
	let totalMovieFound = [];
	let totalTvFound = [];

	const googleApiKeyRegex = /^AIza[0-9A-Za-z_\-]{30,}$/ 
	const apikeyGemini = document.getElementById("gemini-api-key").value;

	const geminiUrl = `${getGeminiUrl(modelName)}?key=${apikeyGemini}`;

	if (apikeyGemini == "") {
		const loadMoreSection = document.getElementById('load-more-section-search');
		loadMoreSection.classList.add('hidden');

		showSnackBar(2500, "Gemini Api Key cannot be empty!", "#fc0404");
	} else {
		if (!googleApiKeyRegex.test(apikeyGemini)) {
			const loadMoreSection = document.getElementById('load-more-section-search');
			loadMoreSection.classList.add('hidden');

			showSnackBar(2500, "Invalid Gemini Api Key Format!", "#fc0404");
		} else {
			$("#movieListSearch").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
			createElementDataLoading("#movieListSearch")

			try {
				const response = await fetch(geminiUrl, {
					method: "POST",
					headers: {
						"Content-Type": "application/json"
					},
					body: JSON.stringify(requestBody)
				});

				if (!response.ok) {
					throw new Error(`HTTP error! Status: ${response.status}`);
				}

				const responseJson = await response.json();
				const aiResponse = responseJson.candidates?.[0]?.content?.parts?.[0]?.text;

				if (modelType == "text") {
					const match = aiResponse.includes("**") ? aiResponse.match(/\*\*(.*?)\*\*/) : aiResponse;
					searchKeyword = match ? match[1] : "";

				} else if (modelType == "image") {
					searchKeyword = aiResponse;
				}

				
				if (searchKeyword == "") {
					$("#movieListSearch").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
					createElementDataNotFound("#movieListSearch")
				} else {
					$("#movieListSearch").html("");
					$("#movieListSearch").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
					runSearchList(currentPageSearch, searchKeyword, totalMovieFound, totalTvFound)
				}
			} catch (error) {
				console.error("Request failed:", error);

				const loadMoreSection = document.getElementById('load-more-section-search');
				loadMoreSection.classList.add('hidden');

				$("#movieListSearch").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
				createElementDataNotFound("#movieListSearch", "Gemini API Error", "Your gemini credential API token is invalid")
			}
		}
	}
}

async function runAllLanguageProvided() {
	const apikey = await decryptString(ciphertext, iv, password);
	
	$.getJSON(baseUrlTmdb+"configuration/languages?api_key="+apikey, function(data){
		availableLanguage = data;
	});
}

async function runMovieTrendingTodayList() {	
	const apikey = await decryptString(ciphertext, iv, password);
	
	$.getJSON(baseUrlTmdb+"trending/movie/day?api_key="+apikey, function(data){
		listReviewMovieData = data.results.map(item => ({
			id: item.id,
			name: item.title,
			poster_path: item.poster_path
		}));

		$.each(data.results, function() {	
			const posterList = document.querySelector("#item-movie-trending-today");
			posterList.innerHTML = "";

			data.results.forEach(data => {
				const imageUrl = data.poster_path == null
						? defaultMovieImage
						: baseImageLoad + data.poster_path;
				
				const slide = document.createElement("div");
				slide.className = "list-tv-movie relative w-1/3 h-[200px] flex-shrink-0 overflow-hidden flex items-center justify-center shadow-lg";
				slide.setAttribute("data-slug", data.id);
				slide.setAttribute("data-ref", "movie");

				// Background overlay
				const img_bg = document.createElement("img");
				img_bg.className = "absolute inset-0 w-full h-full object-cover rounded z-0";
				img_bg.src = imageUrl;
				img_bg.alt = `${data.poster_path} Logo`;

				const overlay = document.createElement("div");
				overlay.className = "absolute inset-0 bg-black bg-opacity-50 rounded z-10";

				const background = document.createElement("div");
				background.className = "absolute inset-0 rounded overflow-hidden";
				background.appendChild(img_bg);
				background.appendChild(overlay);

				slide.appendChild(background);

				// Anchor tag
				const a = document.createElement("a");
				a.href = "#item-detail";
				a.className = "relative z-10 flex items-center justify-center";

				// Centered and sized image
				const img = document.createElement("img");
				img.className = "w-[100px] h-[150px] object-cover rounded";
				img.src = imageUrl;
				img.alt = `${data.poster_path} Logo`;

				a.appendChild(img);

				// Caption
				const caption = document.createElement("p");
				caption.className = "absolute bottom-2 left-2 text-[#f8f8ff] text-xs bg-black bg-opacity-60 px-2 py-1 rounded z-20";
				caption.textContent = data.title || "Movie Title";

				// Append elements
				slide.appendChild(caption);
				slide.appendChild(a);
				posterList.appendChild(slide);
			});
		});

		runReviewListHome(listReviewMovieData, "movie", 1)
	});
}

async function runTvTrendingTodayList() {
	const apikey = await decryptString(ciphertext, iv, password);

	$.getJSON(baseUrlTmdb+"trending/tv/day?api_key="+apikey, function(data){
		listReviewTvShowData = data.results.map(item => ({
			id: item.id,
			name: item.name,
			poster_path: item.poster_path
		}));

		$.each(data.results, function(){	
			const posterList = document.querySelector("#item-tv-trending-today");
			posterList.innerHTML = "";

			data.results.forEach(data => {
				const imageUrl = data.poster_path == null
						? defaultMovieImage
						: baseImageLoad + data.poster_path;
				
				const slide = document.createElement("div");
				slide.className = "list-tv-movie relative w-1/3 h-[200px] flex-shrink-0 overflow-hidden flex items-center justify-center shadow-lg";
				slide.setAttribute("data-slug", data.id);
				slide.setAttribute("data-ref", "tv");

				// Background overlay
				const img_bg = document.createElement("img");
				img_bg.className = "absolute inset-0 w-full h-full object-cover rounded z-0";
				img_bg.src = imageUrl;
				img_bg.alt = `${data.poster_path} Logo`;

				const overlay = document.createElement("div");
				overlay.className = "absolute inset-0 bg-black bg-opacity-50 rounded z-10";

				const background = document.createElement("div");
				background.className = "absolute inset-0 rounded overflow-hidden";
				background.appendChild(img_bg);
				background.appendChild(overlay);

				slide.appendChild(background);

				// Anchor tag
				const a = document.createElement("a");
				a.href = "#item-detail";
				a.className = "relative z-10 flex items-center justify-center";

				// Centered and sized image
				const img = document.createElement("img");
				img.className = "w-[100px] h-[150px] object-cover rounded";
				img.src = imageUrl;
				img.alt = `${data.poster_path} Logo`;

				a.appendChild(img);

				// Caption
				const caption = document.createElement("p");
				caption.className = "absolute bottom-2 left-2 text-[#f8f8ff] text-xs bg-black bg-opacity-60 px-2 py-1 rounded z-20";
				caption.textContent = data.name || "TV Show Title";

				// Append elements
				slide.appendChild(caption);
				slide.appendChild(a);
				posterList.appendChild(slide);
			});
		});

		runReviewListHome(listReviewTvShowData, "tv", 1)
	});
}

async function runCastTrendingTodayList() {
	const apikey = await decryptString(ciphertext, iv, password);

	$.getJSON(baseUrlTmdb+"trending/person/day?api_key="+apikey, function(data){
		$.each(data.results, function(){	
			const posterList = document.querySelector("#item-cast-trending-today");
			posterList.innerHTML = "";

			data.results.forEach(data => {
				const imageUrl = data.profile_path == null
						? getDefaultCastImage(data.gender)
						: baseImageLoad + data.profile_path;

				const slide = document.createElement("div");
				slide.className = "list-cast relative w-1/3 h-[200px] flex-shrink-0 overflow-hidden flex items-center justify-center shadow-lg";
				slide.setAttribute("data-slug", data.id);
				slide.setAttribute("data-ref", "cast");

				// Background overlay
				const img_bg = document.createElement("img");
				img_bg.className = "absolute inset-0 w-full h-full object-cover rounded z-0";
				img_bg.src = imageUrl;
				img_bg.alt = `${data.poster_path} Logo`;

				const overlay = document.createElement("div");
				overlay.className = "absolute inset-0 bg-black bg-opacity-50 rounded z-10";

				const background = document.createElement("div");
				background.className = "absolute inset-0 rounded overflow-hidden";
				background.appendChild(img_bg);
				background.appendChild(overlay);

				slide.appendChild(background);

				// Anchor tag
				const a = document.createElement("a");
				a.href = "#item-cast";
				a.className = "relative z-10 flex items-center justify-center";

				// Centered and sized image
				const img = document.createElement("img");
				img.className = "w-[100px] h-[150px] object-cover rounded";
				img.src = imageUrl;
				img.alt = `${data.poster_path} Logo`;

				a.appendChild(img);

				// Caption
				const caption = document.createElement("p");
				caption.className = "absolute bottom-2 left-2 text-[#f8f8ff] text-xs bg-black bg-opacity-60 px-2 py-1 rounded z-20";
				caption.textContent = data.name || "Cast Name";

				// Append elements
				slide.appendChild(caption);
				slide.appendChild(a);
				posterList.appendChild(slide);
			});
		});
	});
}

async function getMovieReviewApi(id, displayType, page = 1, onComplete = () => {}) {
	if (id == "" || displayType == "") {
		return;
	}

	const apikey = await decryptString(ciphertext, iv, password);

	return $.getJSON(`${baseUrlTmdb}${displayType}/${id}/reviews?page=${page}&api_key=${apikey}`)
		.then(data => {
			onComplete(data);
			return data;
		});
}

async function runReviewListHome(listOfData = [], displayType = "", page = 1) {
	if (listOfData.length < 1) {
		return;
	}

	let listReview = [];

	const fetchAllReviews = () => {
		const promises = listOfData.map(dataContent => {
			return getMovieReviewApi(dataContent.id, displayType, page)
			.then(data => {
				if (data.results.length >= 2) {
					const resultReview = {
						id: dataContent.id,
						name: dataContent.name,
						poster_path: dataContent.poster_path,
						reviews: data.results
					}

					listReview.push(resultReview);
				}
			});
		});

		return Promise.all(promises);
	};

	fetchAllReviews().then(() => {		
		if (listReview.length < 1) return;

		const reviewList = document.querySelector("#item-reviews-trending-today");
		reviewList.innerHTML = "";

		const takeOnly = listReview
					.sort()
					.slice(0, 20);
		
		takeOnly.forEach(itemReviews => {
			const imageUrl = itemReviews.poster_path == null
			? "https://i1.sndcdn.com/avatars-000245472345-2odmx5-t240x240.jpg"
			: baseImageLoad + itemReviews.poster_path;

			const container = document.createElement("div");
			container.className = "relative h-[300px] w-[380px] rounded-xl m-2 shrink-0 btn-review-home";
			container.setAttribute("data-slug", itemReviews.id)
			container.setAttribute("data-ref", displayType)
			container.setAttribute("data-image", itemReviews.poster_path)
			container.setAttribute("data-title-name", itemReviews.name)

			const image_bg = document.createElement("img");
			image_bg.src = imageUrl;
			image_bg.className = "w-full h-full object-cover rounded shadow-lg opacity-50 backdrop-blur-lg";

			container.appendChild(image_bg);

			const imageWrapper = document.createElement("div");
			imageWrapper.className = "absolute top-[20px] left-[120px] w-[150px] h-[250px] flex justify-center items-center";

			const image = document.createElement("img");
			image.src = imageUrl;
			image.className = "w-full h-full object-cover rounded shadow-lg";

			const a = document.createElement("a");
			a.href = "#item-all-review";
			a.appendChild(image);

			imageWrapper.appendChild(a);
			container.appendChild(imageWrapper);

			container.appendChild(createReviewBox("top-[70px] w-[150px] left-[10px] z-20 shadow-lg", itemReviews.reviews[0].author_details.username, itemReviews.name, itemReviews.reviews[0].author_details.rating));
			container.appendChild(createReviewBox("bottom-[70px] w-[150px] right-[10px] z-30 shadow-lg", itemReviews.reviews[1].author_details.username, itemReviews.name, itemReviews.reviews[1].author_details.rating));

			reviewList.append(container);
		});
	});

	function createReviewBox(positionClasses, username, movieTitle, ratingStar) {
		const wrapper = document.createElement("div");
		wrapper.className = `absolute ${positionClasses} text-sm z-20 rounded-sm shadow`;

		const card = document.createElement("div");
		card.className = "max-w-sm p-2 bg-white/40 rounded-xl shadow-md space-y-1";

		const name = document.createElement("div");
		name.className = "text-[10px] text-gray-400";
		name.textContent = truncateLongTitle("@"+username, 15);

		const title = document.createElement("div");
		title.className = "text-[12px] font-semibold text-gray-100";
		title.textContent = truncateLongTitle(movieTitle, 20);

		const starContainer = document.createElement("div");
		starContainer.className = "flex items-center space-x-1 text-[#f8f8ff]";

		var rate = ratingStar == null || ratingStar == "" ? "0" : ratingStar
		const starFull = "⭐";
		starContainer.innerHTML = `${starFull} ${rate}/10`;

		card.appendChild(name);
		card.appendChild(title);
		card.appendChild(starContainer);

		wrapper.appendChild(card);
			return wrapper;
	}
}

async function runReviewList(id = "", displayType = "", parentList = "", page = 1, maxItem = 10, maxCommentLength = 150, addReadMoreButton = false, onComplete = () => {}) {
	if (id == "") {
		return;
	}

	getMovieReviewApi(id, displayType, page, (data) => {
		if (data.results.length < 1 && page < 2) {
			$(parentList).html("No Reviews");
		}

		createElementReviewList(data.results, parentList, maxItem, maxCommentLength, addReadMoreButton);
		onComplete(data.results);
	});
}

// Fills the review page hero (banner + poster + title/release/genre/rating/
// overview), same design as the movie/TV detail page. Used by every path that
// opens the review page (clicking a review card, "See More Reviews", and a
// cold deep link / refresh of /review/{type}/{id}).
async function openReviewHeader(id = "", displayType = "") {
	if (id == "" || displayType == "") {
		return;
	}

	const apikey = await decryptString(ciphertext, iv, password);

	$.getJSON(`${baseUrlTmdb}${displayType}/${id}?api_key=${apikey}`, function(data) {
		const title = data.title || data.name || "N/A";
		const posterUrl = data.poster_path == null
			? defaultMovieImage
			: baseImageLoad + data.poster_path;
		const bannerUrl = data.backdrop_path == null
			? defaultMovieImage
			: baseBackdropLoad + data.backdrop_path;
		const releaseDate = data.release_date || data.first_air_date;

		$("#review-movie-title").text(title);
		$("#review-movie-poster").attr("src", posterUrl);
		$("#review-movie-poster-bg").attr("src", posterUrl);
		$("#review-banner").attr("src", bannerUrl);
		$("#review-movie-release").text(releaseDate ? convertDate(releaseDate) : "N/A");
		$("#review-movie-rating").text(`${Number((data.vote_average || 0).toFixed(1))}/10`);
		$("#review-movie-overview").text(data.overview && data.overview.length > 0 ? data.overview : "No overview is available");

		const genreContainer = document.getElementById("review-genre-tags");
		genreContainer.innerHTML = "";
		const genres = data.genres && data.genres.length > 0 ? data.genres : [{ name: "Unknown genre" }];
		genres.forEach(genre => {
			const span = document.createElement("span");
			span.className = "px-4 py-1 bg-[#363636] text-yellow-400 font-medium rounded-full text-xs shadow";
			span.textContent = genre.name;
			genreContainer.appendChild(span);
		});

		$("#btn-load-more-all-review").attr("data-ref", displayType);
		$("#btn-load-more-all-review").attr("data-slug", id);
		$("#btn-load-more-all-review").attr("data-image", data.poster_path);
		$("#btn-load-more-all-review").attr("data-title-name", title);
	});
}

// Reviewer's review detail page: one review's full text, fetched by its own
// review id, shown in the same hero layout as the Review page (repurposed
// for the reviewer's name/avatar/rating instead of a movie/show).
async function runReviewDetail(reviewId) {
	if (!reviewId) {
		return;
	}

	const apikey = await decryptString(ciphertext, iv, password);

	$.getJSON(`${baseUrlTmdb}review/${reviewId}?api_key=${apikey}`, function(data) {
		const authorName = data.author_details.name || data.author_details.username || "Anonymous";
		const rawAvatarPath = data.author_details.avatar_path;

		// TMDB prefixes an already-complete external avatar URL (e.g. Gravatar)
		// with a leading "/" instead of a normal TMDB-relative path. Prepending
		// baseImageLoad to that would produce a broken, double-prefixed URL.
		// No avatar at all -> same connectkaro placeholder used for reviewer
		// avatars everywhere else in the app (review list cards).
		let avatarUrl;
		if (rawAvatarPath == null) {
			avatarUrl = "https://i1.sndcdn.com/avatars-000245472345-2odmx5-t240x240.jpg";
		} else if (/^\/https?:\/\//i.test(rawAvatarPath)) {
			avatarUrl = rawAvatarPath.substring(1);
		} else {
			avatarUrl = baseImageLoad + rawAvatarPath;
		}

		if (avatarUrl.includes("2297419_orig.jpg")) {
			avatarUrl = "https://i1.sndcdn.com/avatars-000245472345-2odmx5-t240x240.jpg";
		}

		$("#review-detail-header-title").text(authorName + "'s All Reviews");
		$("#review-detail-name").text(authorName);
		$("#review-detail-poster").attr("src", avatarUrl);
		$("#review-detail-time").text(timeAgo(data.updated_at || data.created_at));
		$("#review-detail-rating").text(data.author_details.rating != null ? data.author_details.rating + "/10" : "No Rating");
		$("#review-detail-content").text(data.content && data.content.length > 0 ? data.content : "No content available");
	});
}

async function runNowPlayingList(currentPage) {
	if (currentPage < 2) {
		$("#movieListNowPlaying").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
		$("#movieListNowPlaying").append("<li class='flex justify-center'>Data not found</li>");
	}

	const apikey = await decryptString(ciphertext, iv, password);
	
	$.getJSON(baseUrlTmdb+"movie/now_playing?page="+currentPage+"&api_key="+apikey+"&include_adult=true", function(data){
		if (data.results.length < 1 && currentPage < 2) {
			$("#movieListNowPlaying").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
			$("#movieListNowPlaying").append("<li class='flex justify-center'>Data not found</li>");
		} else if (data.results.length >= 1 && currentPage < 2) {
			$("#movieListNowPlaying").html("");
		}
		$("#movieListNowPlaying").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");

		$.each(data.results, function(index, item) {
			createItemElementMovieTvShow("movieListNowPlaying", item, "movie");
		});

		if (data.results.length > 0) {
			const loadMoreSection = document.getElementById('load-more-section-main');
			loadMoreSection.classList.remove('hidden');
		} else {
			const loadMoreSection = document.getElementById('load-more-section-main');
			loadMoreSection.classList.add('hidden');
		}
	});
}

async function runUpcomingList(currentPage) {
	if (currentPage < 2) {
		$("#movieListUpcoming").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
		$("#movieListUpcoming").append("<li class='flex justify-center'>Data not found</li>");
	}

	const apikey = await decryptString(ciphertext, iv, password);
	
	$.getJSON(baseUrlTmdb+"movie/upcoming?page="+currentPage+"&api_key="+apikey+"&include_adult=true", function(data){
		if (data.results.length < 1 && currentPage < 2) {
			$("#movieListUpcoming").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
			$("#movieListUpcoming").append("<li class='flex justify-center'>Data not found</li>");
		}  else if (data.results.length >= 1 && currentPage < 2) {
			$("#movieListUpcoming").html("");
		}

		$("#movieListUpcoming").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");

		$.each(data.results, function(index, item){
			createItemElementMovieTvShow("movieListUpcoming", item, "movie");
		});

		if (data.results.length > 0) {
			const loadMoreSection = document.getElementById('load-more-section-upcoming');
			loadMoreSection.classList.remove('hidden');
		} else {
			const loadMoreSection = document.getElementById('load-more-section-upcoming');
			loadMoreSection.classList.add('hidden');
		}
	});
}

async function runTopRatedList(currentPage) {
	if (currentPage < 2) {
		$("#movieListTopRated").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
		$("#movieListTopRated").append("<li class='flex justify-center'>Data not found</li>");
	}

	const apikey = await decryptString(ciphertext, iv, password);
	
	$.getJSON(baseUrlTmdb+"movie/top_rated?page="+currentPage+"&api_key="+apikey+"&include_adult=true", function(data){
		if (data.results.length < 1 && currentPage < 2) {
			$("#movieListTopRated").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
			$("#movieListTopRated").append("<li class='flex justify-center'>Data not found</li>");
		} else if (data.results.length >= 1 && currentPage < 2) {
			$("#movieListTopRated").html("");
		}

		$("#movieListTopRated").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");

		$.each(data.results, function(index, item){
			createItemElementMovieTvShow("movieListTopRated", item, "movie");
		});

		if (data.results.length > 0) {
			const loadMoreSection = document.getElementById('load-more-section-top-rated');
			loadMoreSection.classList.remove('hidden');
		} else {
			const loadMoreSection = document.getElementById('load-more-section-top-rated');
			loadMoreSection.classList.add('hidden');
		}
	});
}

async function runPopularList(currentPage) {
	if (currentPage < 2) {
		$("#movieListPopular").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
		$("#movieListPopular").append("<li class='flex justify-center'>Data not found</li>");
	}
	const apikey = await decryptString(ciphertext, iv, password);
	
	$.getJSON(baseUrlTmdb+"movie/popular?page="+currentPage+"&api_key="+apikey+"&include_adult=true", function(data){
		if (data.results.length < 1 && currentPage < 2) {
			$("#movieListPopular").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
			$("#movieListPopular").append("<li class='flex justify-center'>Data not found</li>");
		} else if (data.results.length >= 1 && currentPage < 2) {
			$("#movieListPopular").html("");
		}

		$("#movieListPopular").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");

		$.each(data.results, function(index, item){
			createItemElementMovieTvShow("movieListPopular", item, "movie");
		});

		if (data.results.length > 0) {
			const loadMoreSection = document.getElementById('load-more-section-popular');
			loadMoreSection.classList.remove('hidden');
		} else {
			const loadMoreSection = document.getElementById('load-more-section-popular');
			loadMoreSection.classList.add('hidden');
		}
	});
}

async function runTvShowNowPlayingList(currentPage) {
	if (currentPage < 2) {
		$("#tvListNowPlaying").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
		$("#tvListNowPlaying").append("<li class='flex justify-center'>Data not found</li>");
	}

	const apikey = await decryptString(ciphertext, iv, password);
	
	$.getJSON(baseUrlTmdb+"tv/airing_today?page="+currentPage+"&api_key="+apikey+"&include_adult=true", function(data){
		if (data.results.length < 1 && currentPage < 2) {
			$("#tvListNowPlaying").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
			$("#tvListNowPlaying").append("<li class='flex justify-center'>Data not found</li>");
		} else if (data.results.length >= 1 && currentPage < 2) {
			$("#tvListNowPlaying").html("");
		}
		$("#tvListNowPlaying").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");

		$.each(data.results, function(index, item){	
			createItemElementMovieTvShow("tvListNowPlaying", item, "tv");
		});

		if (data.results.length > 0) {
			const loadMoreSection = document.getElementById('load-more-section-tv-main');
			loadMoreSection.classList.remove('hidden');
		} else {
			const loadMoreSection = document.getElementById('load-more-section-tv-main');
			loadMoreSection.classList.add('hidden');
		}
	});
}

async function runTvShowPopularList(currentPage) {
	if (currentPage < 2) {
		$("#tvListPopular").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
		$("#tvListPopular").append("<li class='flex justify-center'>Data not found</li>");
	}

	const apikey = await decryptString(ciphertext, iv, password);
	
	$.getJSON(baseUrlTmdb+"tv/popular?page="+currentPage+"&api_key="+apikey+"&include_adult=true", function(data){
		if (data.results.length < 1 && currentPage < 2) {
			$("#tvListPopular").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
			$("#tvListPopular").append("<li class='flex justify-center'>Data not found</li>");
		} else if (data.results.length >= 1 && currentPage < 2) {
			$("#tvListPopular").html("");
		}
		$("#tvListPopular").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");

		$.each(data.results, function(index, item){		
			createItemElementMovieTvShow("tvListPopular", item, "tv");
		});

		if (data.results.length > 0) {
			const loadMoreSection = document.getElementById('load-more-section-tv-popular');
			loadMoreSection.classList.remove('hidden');
		} else {
			const loadMoreSection = document.getElementById('load-more-section-tv-popular');
			loadMoreSection.classList.add('hidden');
		}
	});
}

async function runTvShowTopRatedList(currentPage) {
	if (currentPage < 2) {
		$("#tvListTopRated").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
		$("#tvListTopRated").append("<li class='flex justify-center'>Data not found</li>");
	}

	const apikey = await decryptString(ciphertext, iv, password);
	
	$.getJSON(baseUrlTmdb+"tv/top_rated?page="+currentPage+"&api_key="+apikey+"&include_adult=true", function(data){
		if (data.results.length < 1 && currentPage < 2) {
			$("#tvListTopRated").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
			$("#tvListTopRated").append("<li class='flex justify-center'>Data not found</li>");
		} else if (data.results.length >= 1 && currentPage < 2) {
			$("#tvListTopRated").html("");
		}
		$("#tvListTopRated").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
		
		$.each(data.results, function(index, item){	
			createItemElementMovieTvShow("tvListTopRated", item, "tv");
		});

		if (data.results.length > 0) {
			const loadMoreSection = document.getElementById('load-more-section-tv-top-rated');
			loadMoreSection.classList.remove('hidden');
		} else {
			const loadMoreSection = document.getElementById('load-more-section-tv-top-rated');
			loadMoreSection.classList.add('hidden');
		}
	});
}

async function runSearchList(currentPage, keyword, totalMovieFound, totalTvFound) {
	const apikey = await decryptString(ciphertext, iv, password);

	// make 2 type of api run synchronously

	let isMovieNotFound = false
	let isTvNotFound = false

	const movieUrl = `${baseUrlTmdb}search/movie?page=${currentPage}&query=${keyword}&api_key=${apikey}&include_adult=true`;
	const tvUrl = `${baseUrlTmdb}search/tv?page=${currentPage}&query=${keyword}&api_key=${apikey}&include_adult=true`;

	// Fetch movies
	const movieResponse = await fetch(movieUrl);
	const movieData = await movieResponse.json();

	// Fetch TV
	const tvResponse = await fetch(tvUrl);
	const tvData = await tvResponse.json();

	totalMovieFound = movieData.results;

	if (movieData.results.length < 1 && currentPage < 2) {
		isMovieNotFound = true;
	}

	totalTvFound = tvData.results;

	if (tvData.results.length < 1 && currentPage < 2) {
		isTvNotFound = true;
	}

	$("#movieListSearch").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");

	movieData.results.forEach(item => {
		createItemElementMovieTvShow("movieListSearch",item, "movie");
	});

	tvData.results.forEach(item => {
		createItemElementMovieTvShow("movieListSearch", item, "tv");
	});

	if (isTvNotFound && isMovieNotFound) {
		$("#movieListSearch").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
		createElementDataNotFound("#movieListSearch")
	}
	
	if (totalMovieFound.length > 0 || totalTvFound.length > 0) {
		const loadMoreSection = document.getElementById('load-more-section-search');
		loadMoreSection.classList.remove('hidden');
	} else {
		const loadMoreSection = document.getElementById('load-more-section-search');
		loadMoreSection.classList.add('hidden');
	}
}

async function runSearchActorList(currentPage, keyword) {
	const apikey = await decryptString(ciphertext, iv, password);

	const url = `${baseUrlTmdb}search/person?page=${currentPage}&query=${keyword}&api_key=${apikey}&include_adult=true`;

	$.getJSON(url, function(data) {
		if (currentPage < 2) {
			$("#actorListSearch").html("");
		}

		if (data.results.length < 1 && currentPage < 2) {
			createElementDataNotFound("#actorListSearch", "No Actor Found");
		} else {
			$("#actorListSearch").addClass("grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8 gap-2");

			data.results.forEach(item => {
				createActorSearchItem(item);
			});
		}

		const loadMoreSection = document.getElementById('load-more-section-search-actor');
		if (data.results.length > 0) {
			loadMoreSection.classList.remove('hidden');
		} else {
			loadMoreSection.classList.add('hidden');
		}
	});
}

function createActorSearchItem(item) {
	const photoCast = item["profile_path"] == null
						? getDefaultCastImage(item["gender"])
						: baseImageLoad + item["profile_path"];

	const $li = $("<li>")
	.addClass("list-cast flex flex-col items-center justify-center text-center py-4")
	.attr("data-ref", "cast")
	.attr("data-slug", item["id"]);

	const $a = $("<a>").attr("href", "#item-cast");

	const $img = $("<img>")
	.addClass("poster-images")
	.attr("alt", "Poster")
	.attr("src", photoCast);

	const $title = $("<p>")
	.addClass("list-item-title")
	.html("<b>" + truncateLongTitle(item["name"], 30) + "</b>");

	const knownFor = (item["known_for"] || [])
		.map(known => known["title"] || known["name"])
		.filter(name => name)
		.slice(0, 2)
		.join(", ");

	const $knownFor = $("<p>").text(knownFor ? "Known for " + knownFor : "");

	$a.append($img);
	$li.append($a, "<br>", $title, $knownFor);

	$("#actorListSearch").append($li);
}

var selectedMovieGenreId = []
var selectedTvGenreId = []
let movieGenre = [];
let tvGenre = [];

function updateGenreSearchTitle() {
	const $title = $("#genre-search-title");

	let displayType = "";
	let selectedIds = [];
	let genreList = [];

	if (selectedMovieGenreId.length > 0) {
		displayType = "Movies";
		selectedIds = selectedMovieGenreId;
		genreList = movieGenre;
	} else if (selectedTvGenreId.length > 0) {
		displayType = "TV Shows";
		selectedIds = selectedTvGenreId;
		genreList = tvGenre;
	} else {
		$title.addClass("hidden").text("");
		return;
	}

	const names = selectedIds
		.map(id => genreList.find(genre => genre.id === id))
		.filter(genre => genre != null)
		.map(genre => genre.name);

	const maxGenresShown = 4;
	let genreText = names.join(", ");

	if (names.length > maxGenresShown) {
		const remaining = names.length - maxGenresShown;
		genreText = `${names.slice(0, maxGenresShown).join(", ")} and ${remaining} more`;
	}

	$title.removeClass("hidden").text(`Here are ${displayType} with ${genreText}`);
}

async function runMovieGenreList() {	
	$('#movieGenreList').append("<li class='px-3 py-1'>No Genre Available</li>");

	const apikey = await decryptString(ciphertext, iv, password);

	$.getJSON(baseUrlTmdb+"genre/movie/list?api_key="+apikey, function(data) {
		movieGenre = data.genres;
		populateItemGenre();
	});

	$("#movieGenreList").on("click", "li", function () {
		const index = $(this).index(); // Get the index of clicked <li>
		runSelectedGenreMovie(index)
	});

	$(document).on("click", "#btn-load-more-genre-list", function () {
		const index = $(this).index(); // Get the index of clicked <li>
		currentPageGenreSearch += 1;
		
		$.getJSON(baseUrlTmdb+"discover/movie?api_key="+apikey+"&with_genres="+movieGenre[index].id, function(data) {	
			$.each(data.results, function(index, item){
				createItemElementMovieTvShow("GenreListSearch", item, "movie");
			});

			if (data.results.length > 0) {
				const section = document.getElementById('load-more-section-genre-list');
				section.classList.remove('hidden');
			} else {
				const section = document.getElementById('load-more-section-genre-list');
				section.classList.add('hidden');
			}
		});
	});

	$("#genre-tags").on("click", "span", function () {
		const id = $(this).attr("data-genre-id");
		const displayType = $(this).attr("data-genre-tag");

		if (displayType === "movie") {
			selectedMovieGenreId = [];
			const i = movieGenre.findIndex(item => item.id === Number(id));
			runSelectedGenreMovie(i)
		}
	});
}

async function runSelectedGenreMovie(index) {
	const apikey = await decryptString(ciphertext, iv, password);

	currentPageGenreSearch = 1;
	selectedTvGenreId = [];
	
	if (movieGenre[index]) {
		if (selectedMovieGenreId.includes(movieGenre[index].id)) {
			const i = selectedMovieGenreId.indexOf(movieGenre[index].id);
			selectedMovieGenreId.splice(i, 1);
		} else {
			selectedMovieGenreId.push(movieGenre[index].id);
		}
		populateItemGenre();
		updateGenreSearchTitle();
		
		const section = document.getElementById('load-more-section-genre-list');
		section.classList.add('hidden');
		
		$("#GenreListSearch").html("");
		if (selectedMovieGenreId.length < 1) return

		$.getJSON(baseUrlTmdb+"discover/movie?api_key="+apikey+"&with_genres="+selectedMovieGenreId.join(","), function(data) {
			$.each(data.results, function(index, item){
				createItemElementMovieTvShow("GenreListSearch", item, "movie");
			});

			if (data.results.length < 1 && currentPageGenreSearch < 2) {
				$("#GenreListSearch").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
				$("#GenreListSearch").append("<li class='flex justify-center'>No movie available</li>");
			}

			if (data.results.length > 0) {
				const section = document.getElementById('load-more-section-genre-list');
				section.classList.remove('hidden');
			} else {
				const section = document.getElementById('load-more-section-genre-list');
				section.classList.add('hidden');
			}
		});
	}
}

async function runTvGenreList() {
	$('#tvGenreList').append("<li class='px-3 py-1'>No Genre Available</li>");

	const apikey = await decryptString(ciphertext, iv, password);
	
	$.getJSON(baseUrlTmdb+"genre/tv/list?api_key="+apikey, function(data) {
		tvGenre = data.genres;
		populateItemGenre();
	});

	$("#tvGenreList").on("click", "li", function () {
		const index = $(this).index(); // Get the index of clicked <li>
		runSelectedGenreTv(index)
	});

	$(document).on("click", "#btn-load-more-genre-list", function () {
		currentPageGenreSearch += 1;
		const index = $(this).index(); // Get the index of clicked <li>
		
		$.getJSON(baseUrlTmdb+"discover/tv?api_key="+apikey+"&with_genres="+tvGenre[index].id, function(data) {	
			$.each(data.results, function(index, item){
				createItemElementMovieTvShow("GenreListSearch", item, "tv");
			});

			if (data.results.length > 0) {
				const section = document.getElementById('load-more-section-genre-list');
				section.classList.remove('hidden');
			} else {
				const section = document.getElementById('load-more-section-genre-list');
				section.classList.add('hidden');
			}
		});
	});

	$("#genre-tags").on("click", "span", function () {
		const id = $(this).attr("data-genre-id");
		const displayType = $(this).attr("data-genre-tag");

		if (displayType === "tv") {
			selectedTvGenreId = []
			const i = tvGenre.findIndex(item => item.id === Number(id));
			runSelectedGenreTv(i)
		}
	});
}

async function runSelectedGenreTv(index) {
	const apikey = await decryptString(ciphertext, iv, password);

	currentPageGenreSearch = 1;
	selectedMovieGenreId = [];

	if (tvGenre[index]) {
		if (selectedTvGenreId.includes(tvGenre[index].id)) {
			const i = selectedTvGenreId.indexOf(tvGenre[index].id);
			selectedTvGenreId.splice(i, 1);
		} else {
			selectedTvGenreId.push(tvGenre[index].id);
		}
		populateItemGenre();
		updateGenreSearchTitle();

		const section = document.getElementById('load-more-section-genre-list');
		section.classList.add('hidden');

		$("#GenreListSearch").html("");
		if (selectedTvGenreId.length < 1) return

		$.getJSON(baseUrlTmdb+"discover/tv?api_key="+apikey+"&with_genres="+selectedTvGenreId.join(","), function(data) {				
			$.each(data.results, function(index, item){
				createItemElementMovieTvShow("GenreListSearch", item, "tv")
			});

			if (data.results.length < 1 && currentPageGenreSearch < 2) {
				$("#GenreListSearch").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
				$("#GenreListSearch").append("<li class='flex justify-center'>No TV show available</li>");
			}

			if (data.results.length > 0) {
				const section = document.getElementById('load-more-section-genre-list');
				section.classList.remove('hidden');
			} else {
				const section = document.getElementById('load-more-section-genre-list');
				section.classList.add('hidden');
			}
		});
	}
}

async function populateItemGenre() {
	const apikey = await decryptString(ciphertext, iv, password);
	
	$('#movieGenreList li').remove();
	$.each(movieGenre, function(index, movieGenre){
		const li = document.createElement("li");

		if (selectedMovieGenreId.includes(this['id'])) {
			li.className = "bg-gradient-to-b from-[#fceda7] to-[#fbef7e] px-4 py-2 rounded-[30px] text-[#333] item-click-genre-active";
		} else {
			li.className = "bg-gradient-to-b from-[#fceda7] to-[#fbef7e] px-4 py-2 rounded-[30px] text-[#333] item-click-genre";
		}

		li.setAttribute("data-genre-id", this['id']);
		li.textContent = this['name']

		const parentList = document.getElementById("movieGenreList");
		parentList.appendChild(li);
	});

	$('#tvGenreList li').remove();
	$.each(tvGenre, function(){
		const li = document.createElement("li");

		if (selectedTvGenreId.includes(this['id'])) {
			li.className = "bg-gradient-to-b from-[#fceda7] to-[#fbef7e] px-4 py-2 rounded-[30px] text-[#333] item-click-genre-active";
		} else {
			li.className = "bg-gradient-to-b from-[#fceda7] to-[#fbef7e] px-4 py-2 rounded-[30px] text-[#333] item-click-genre";
		}

		li.setAttribute("data-genre-id", this['id']);
		li.textContent = this['name']

		const parentList = document.getElementById("tvGenreList");
		parentList.appendChild(li);
	});
}

function truncateLongTitle(title, maxLength) {
	if (title?.length <= maxLength) {
		return title;
	}
	return title?.substring(0, maxLength - 3) + '...';
}

function setGenresAndOverview(data, displayType, isDisplayOnly) {
	document.getElementById("item-overview").textContent = data.overview.length < 1 ? "No overview is available" : data.overview;

	const genreContainer = document.getElementById("genre-tags");
	genreContainer.innerHTML = "";

	if (data.genres < 1) {
		const span = document.createElement("span");
		span.className = "px-4 py-1 bg-[#363636] hover:bg-[#2a2a2a] text-yellow-400 font-medium rounded-full text-xs shadow transition-all item-genre-tv-movie-unknown";
		span.textContent = "Unknown genre";
		genreContainer.appendChild(span);
	} else {
		data.genres.forEach(genre => {
			const a = document.createElement("a");
			a.href = isDisplayOnly ? "#" : "#find-genre";

			const span = document.createElement("span");
			span.className = "px-4 py-1 bg-[#363636] hover:bg-[#2a2a2a] text-yellow-400 font-medium rounded-full text-xs shadow transition-all item-genre-tv-movie";
			span.setAttribute("data-genre-id", genre.id);
			span.setAttribute("data-genre-tag", displayType);
			span.textContent = genre.name;

			a.appendChild(span)
			genreContainer.appendChild(a);
		});
	}
}

function languageCode(languageCode) {
		const subs = "Sub"
		const entry = availableLanguage.find(lang => lang.iso_639_1 === languageCode);

		if (entry != null) {
			if (entry.name === "" || entry.name.toLowerCase() === entry.english_name) {
				return entry.english_name+" "+subs
			} else {
				return entry.english_name+" ("+entry.name+")"+" "+subs
			}
		} else {
			return "N/A"+" "+subs
		}
}

function countryCodeToFlagEmoji(countryCode) {
	return countryCode
		.toUpperCase()
		.replace(/./g, char =>
		String.fromCodePoint(127397 + char.charCodeAt())
	);
}

function setDetailHeaderTitle(title) {
	const el = document.getElementById("detail-header-title");
	if (el) {
		el.textContent = title || "Detail Page";
	}
}

// Watch providers (flatrate/rent/buy, deduped) shown horizontally below the
// description, using TMDB's own watch/providers endpoint for movie or tv.
async function runWatchProviders(id, displayType) {
	const $wrapper = $("#item-watch-providers-wrapper");
	const $list = $("#item-watch-providers");

	$list.html("");
	$wrapper.addClass("hidden");

	const apikey = await decryptString(ciphertext, iv, password);

	$.getJSON(`${baseUrlTmdb}${displayType}/${id}/watch/providers?api_key=${apikey}`, function(data) {
		const region = data.results && data.results.US;
		if (!region) {
			return;
		}

		const seenProviderId = new Set();
		const providers = [].concat(region.flatrate || [], region.rent || [], region.buy || [])
			.filter(provider => {
				if (seenProviderId.has(provider.provider_id)) {
					return false;
				}
				seenProviderId.add(provider.provider_id);
				return true;
			});

		if (providers.length < 1) {
			return;
		}

		providers.forEach(provider => {
			const logoUrl = provider.logo_path == null
				? defaultMovieImage
				: baseProviderLogoLoad + provider.logo_path;

			const $li = $("<li>").addClass("flex-none flex flex-col items-center gap-1 w-16");
			const $img = $("<img>")
				.attr("src", logoUrl)
				.attr("alt", provider.provider_name)
				.attr("title", provider.provider_name)
				.addClass("w-12 h-12 rounded-lg object-cover shadow");
			const $name = $("<p>").addClass("text-[10px] text-gray-400 text-center truncate w-full").text(provider.provider_name);

			$li.append($img, $name);
			$list.append($li);
		});

		$wrapper.removeClass("hidden");
	});
}

async function runDetailMovieData(movieId, isDisplayOnly = false) {
	if (movieId == null) {
		return;
	}

	let backdropImages = [];

	var hrefCast = isDisplayOnly ? "#" : "#item-cast";
	var hrefSimilar = isDisplayOnly ? "#" : "#item-detail";
		

	$("#itemSimilarTitle").text("Similar movies you'd like");
	$("#item-reviews-title").text("What they said about this movie?");

	$("#item-images-alternate").on("click", "li", function () {
		const index = $(this).index(); // Get the index of clicked <li>
		if (backdropImages[index]) {
			const selectedPath = backdropImages[index].file_path;
			const imageUrl = selectedPath
			? baseBackdropLoad + selectedPath
			: defaultMovieImage;

			$("#item-banner").attr("src", imageUrl);
			startBannerAutoCycle(backdropImages, index);
		}
	});

	const apikey = await decryptString(ciphertext, iv, password);

	runWatchProviders(movieId, "movie");

	$.getJSON(baseUrlTmdb+"movie/"+movieId+"/similar?api_key="+apikey+"&include_adult=true", function(data) {
		$("#itemListSimilar").html("");

		$("#itemListSimilar").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
		if (data.results.length < 1) {
			$("#itemListSimilar").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
			$("#itemListSimilar").append("<li><i>Similar movie not found</i></li>");
		}

		$.each(data.results, function(index, item) {
			createItemElementMovieTvShow("itemListSimilar", item, "movie", hrefSimilar);
		});
	});

	$.getJSON(baseUrlTmdb+"movie/"+movieId+"/images?api_key="+apikey, function(data) {
		const posterList = document.getElementById("item-images-alternate");
			posterList.innerHTML = "";

			backdropImages = data.backdrops;
			startBannerAutoCycle(backdropImages);
			data.backdrops.forEach((data, index) => {
				const imageUrl = data.file_path == null
					? defaultMovieImage
					: baseImageLoad + data.file_path;

			const li = document.createElement("li");
			li.className = "flex-none w-40";
			li.setAttribute("data-movie-id", index);

			const img = document.createElement("img");
				img.src = imageUrl;
				img.alt = `${data.file_path} Logo`;
				img.className = "rounded-lg shadow-md w-full h-auto";
				li.appendChild(img);

			posterList.appendChild(li);
		});
	});

	$.getJSON(baseUrlTmdb+"movie/"+movieId+"/videos?api_key="+apikey, function(data) {
		const youtubeVideoList = document.getElementById("item-videos");
		youtubeVideoList.innerHTML = "";
		
		if (data.results.length > 0) {
			const section = document.getElementById('section-videos');
			section.classList.remove('hidden');
		} else {
			const section = document.getElementById('section-videos');
			section.classList.add('hidden');
		}

		const takeOnly = data.results
					.sort()
					.slice(0, 6);

		takeOnly.forEach(data => {
			const card = document.createElement("li");
			card.className = "rounded-xl shadow-lg overflow-hidden";

			const iframe = document.createElement("iframe");
			iframe.className = "w-full h-64";
			iframe.src = "https://www.youtube.com/embed/"+data.key;
			iframe.title = data.name;
			iframe.allowFullscreen = true;
			iframe.setAttribute("frameborder", "0");
			iframe.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture");

			const content = document.createElement("div");
			content.className = "p-3";

			const title = document.createElement("div");
			title.className = "text-sm font-semibold mb-1";
			title.textContent = data.name;

			const episodes = document.createElement("div");
			episodes.className = "text-xs text-navy-400";
			episodes.textContent = `Available on ${data.site}`;

			content.appendChild(title);
			content.appendChild(episodes);

			card.appendChild(iframe);
			card.appendChild(content);

			youtubeVideoList.appendChild(card);
		});

	});

	$.getJSON(baseUrlTmdb+"movie/"+movieId+"?api_key="+apikey+"&include_adult=true&append_to_response=credits", function(data) {
		setGenresAndOverview(data, "movie", isDisplayOnly);

		const imageUrl = data.poster_path == null
					? defaultMovieImage
					: baseImageLoad + data.poster_path;

		document.getElementById("item-title").textContent = data.title;
		setDetailHeaderTitle(data.title);
		document.getElementById("item-release").textContent = convertDate(data.release_date);
		document.getElementById("item-rating").textContent = `${Number((data.vote_average || 0).toFixed(1))}/10`;
		document.getElementById("item-poster").src = imageUrl;

		const backdropUrl = data.backdrop_path == null
					? defaultMovieImage
					: baseBackdropLoad + data.backdrop_path;

		document.getElementById("item-banner").src = backdropUrl;
		document.getElementById("item-bg").src = imageUrl;
		document.getElementById("item-tagline").textContent = data.tagline || "No tagline available.";

		// production house
		const productionList = document.getElementById("item-production");
		productionList.innerHTML = "N/A";

		if (data.production_companies.length > 0) {
			productionList.innerHTML = "";
		}

		data.production_companies.forEach(company => {
			createItemElementProduction(company);
		});

		// casts
		var allCasts = data.credits.cast || [];
		var castShown = 0;
		const castPerPage = 8;

		$("#item-casts").html(allCasts.length > 0 ? "" : "N/A");

		function showMoreCast() {
			allCasts.slice(castShown, castShown + castPerPage).forEach(cast => {
				createItemElementCast(cast, "cast", hrefCast);
			});
			castShown += castPerPage;
			if (castShown >= allCasts.length) {
				$("#load-more-cast").addClass("hidden");
			} else {
				$("#load-more-cast").removeClass("hidden");
			}
		}

		showMoreCast();

		$(document).off("click", "#btn-load-more-cast").on("click", "#btn-load-more-cast", function () {
			showMoreCast();
		});

		// country released
	
		let flagString = "";
		$.each(data.origin_country, function(index, countryCode) {
			flagString += countryCodeToFlagEmoji(countryCode) + " ";
		});
		document.getElementById("item-country-flag").textContent = flagString.trim();

		document.getElementById("item-total-episode").innerHTML = "";
		document.getElementById("item-total-season").innerHTML = "";

		$("#section-season").addClass("hidden");
		$("#section-revenue").removeClass("hidden");
		$("#item-season").html("");
		$("#season-episode-wrapper").addClass("hidden");
		$("#season-episode-list").html("");

		document.getElementById("item-revenue").textContent =
		data.revenue ? `$${data.revenue.toLocaleString()}` : "N/A";

		document.getElementById("item-languages").textContent =
		data.spoken_languages.map(lang => lang.english_name).join(", ") || "N/A";

		if (data?.adult) {
			document.getElementById("item-rating-age").textContent = "Unrated (17+)";
			document.getElementById("item-rating-age").className = "inline-block px-3 py-1 bg-red-600/40 text-[#f8f8ff] text-xs font-bold rounded-full";
		} else {
			document.getElementById("item-rating-age").textContent = "All Ages";
			document.getElementById("item-rating-age").className = "inline-block px-3 py-1 bg-green-600/40 text-[#f8f8ff] text-xs font-bold rounded-full";
		}

		$("#btn-load-more-review").attr("data-ref", "movie");
		$("#btn-load-more-review").attr("data-slug", movieId);
		$("#btn-load-more-review").attr("data-image", data.poster_path);		
		$("#btn-load-more-review").attr("data-title-name", data.title);
	});

	$.getJSON(baseUrlTmdb+"movie/"+movieId+"/external_ids?api_key="+apikey, function(dataId) {
		if (dataId.imdb_id !== null) {
			$.getJSON(baseUrlTmdb+"find/"+dataId.imdb_id+"?api_key="+apikey+"&external_source=imdb_id", function(data) {
				const imageUrl = data.movie_results[0].poster_path == null
						? defaultMovieImage
						: baseImageLoad + data.movie_results[0].poster_path;

				document.getElementById("item-title").textContent = data.movie_results[0].title;
		setDetailHeaderTitle(data.movie_results[0].title);
				document.getElementById("item-release").textContent = convertDate(data.movie_results[0].release_date);
				document.getElementById("item-rating").textContent = `${Number((data.movie_results[0].vote_average || 0).toFixed(1))}/10`;
				document.getElementById("item-poster").src = imageUrl;
				document.getElementById("item-bg").src = imageUrl;
			});
		}
	});

	$("#item-reviews").html("");
	
	runReviewList(movieId, "movie", "#item-reviews", 1, 3, 150, true, (listReview) => {
		if (listReview.length < 3) {
			$("#load-more-reviews").addClass("hidden")
		} else {
			$("#load-more-reviews").removeClass("hidden")
		}
  	})
}

async function runDetailTvShowData(tvShowId, isDisplayOnly = false) {
	if (tvShowId == null) {
		return;
	}

	let backdropImages = [];

	var hrefCast = isDisplayOnly ? "#" : "#item-cast";
	var hrefSimilar = isDisplayOnly ? "#" : "#item-detail";


	$("#itemSimilarTitle").text("Similar TV show you'd like");
	$("#item-reviews-title").text("What they said about this TV show?");

	$("#item-images-alternate").on("click", "li", function () {
		const index = $(this).index();
		if (backdropImages[index]) {
			const selectedPath = backdropImages[index].file_path;
			const imageUrl = selectedPath
			? baseBackdropLoad + selectedPath
			: defaultMovieImage;

			$("#item-banner").attr("src", imageUrl);
			startBannerAutoCycle(backdropImages, index);
		}
	});

	const apikey = await decryptString(ciphertext, iv, password);

	runWatchProviders(tvShowId, "tv");

	$.getJSON(baseUrlTmdb+"tv/"+tvShowId+"/images?api_key="+apikey, function(data) {
		const posterList = document.getElementById("item-images-alternate");
			posterList.innerHTML = "";

			backdropImages = data.backdrops;
			startBannerAutoCycle(backdropImages);
			data.backdrops.forEach(data => {
				const imageUrl = data.file_path == null
					? defaultMovieImage
					: baseImageLoad + data.file_path;

			const li = document.createElement("li");
			li.className = "flex-none w-40";

			const img = document.createElement("img");
				img.src = imageUrl;
				img.alt = `${data.file_path} Logo`;
				img.className = "rounded-lg shadow-md w-full h-auto";
				li.appendChild(img);

			posterList.appendChild(li);
		});
	});

	$.getJSON(baseUrlTmdb+"tv/"+tvShowId+"/similar?api_key="+apikey+"&include_adult=true", function(data) {
		
		$("#itemListSimilar").html("");
		$("#itemListSimilar").addClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");

		if (data.results.length < 1) {
			$("#itemListSimilar").removeClass("grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-2");
			$("#itemListSimilar").append("<li><i>Similar tv show not found</i></li>");
		}

		$.each(data.results, function(index, item){
			createItemElementMovieTvShow("itemListSimilar", item, "tv", hrefSimilar);
		});
	});

	$.getJSON(baseUrlTmdb+"tv/"+tvShowId+"/videos?api_key="+apikey, function(data) {
		const youtubeVideoList = document.getElementById("item-videos");
		youtubeVideoList.innerHTML = "";
		
		if (data.results.length > 0) {
			const section = document.getElementById('section-videos');
			section.classList.remove('hidden');
		} else {
			const section = document.getElementById('section-videos');
			section.classList.add('hidden');
		}

		const takeOnly = data.results
					.sort()
					.slice(0, 6);

		takeOnly.forEach(data => {
			const card = document.createElement("li");
			card.className = "rounded-xl shadow-lg overflow-hidden";

			const iframe = document.createElement("iframe");
			iframe.className = "w-full h-64";
			iframe.src = "https://www.youtube.com/embed/"+data.key;
			iframe.title = data.name;
			iframe.allowFullscreen = true;
			iframe.setAttribute("frameborder", "0");
			iframe.setAttribute("allow", "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture");

			const content = document.createElement("div");
			content.className = "p-3";

			const title = document.createElement("div");
			title.className = "text-sm font-semibold mb-1";
			title.textContent = data.name;

			const episodes = document.createElement("div");
			episodes.className = "text-xs text-navy-400";
			episodes.textContent = `Available on ${data.site}`;

			content.appendChild(title);
			content.appendChild(episodes);

			card.appendChild(iframe);
			card.appendChild(content);

			youtubeVideoList.appendChild(card);
		});

	});

	$.getJSON(baseUrlTmdb+"tv/"+tvShowId+"?api_key="+apikey+"&include_adult=true&append_to_response=credits", function(data) {
		setGenresAndOverview(data, "tv", isDisplayOnly);

		const imageUrl = data.poster_path == null
						? defaultMovieImage
						: baseImageLoad + data.poster_path;

		document.getElementById("item-title").textContent = data.name;
		setDetailHeaderTitle(data.name);
		document.getElementById("item-release").textContent = convertDate(data.first_air_date);
		document.getElementById("item-rating").textContent = `${Number((data.vote_average || 0).toFixed(1))}/10`;
		document.getElementById("item-poster").src = imageUrl;

		const backdropUrl = data.backdrop_path == null
					? defaultMovieImage
					: baseBackdropLoad + data.backdrop_path;

		document.getElementById("item-banner").src = backdropUrl;
		document.getElementById("item-bg").src = imageUrl;
		document.getElementById("item-tagline").textContent = data.tagline || "No tagline available.";

		// production house
		const productionList = document.getElementById("item-production");
		productionList.innerHTML = "N/A";

		if (data.production_companies.length > 0) {
			productionList.innerHTML = "";
		}

		data.production_companies.forEach(company => {
			createItemElementProduction(company);
		});
		
		// casts
		var allCasts = data.credits.cast || [];
		var castShown = 0;
		const castPerPage = 8;

		$("#item-casts").html(allCasts.length > 0 ? "" : "N/A");

		function showMoreCast() {
			allCasts.slice(castShown, castShown + castPerPage).forEach(cast => {
				createItemElementCast(cast, "cast", hrefCast);
			});
			castShown += castPerPage;
			if (castShown >= allCasts.length) {
				$("#load-more-cast").addClass("hidden");
			} else {
				$("#load-more-cast").removeClass("hidden");
			}
		}

		showMoreCast();

		$(document).off("click", "#btn-load-more-cast").on("click", "#btn-load-more-cast", function () {
			showMoreCast();
		});

		// country released

		let flagString = "";
		$.each(data.origin_country, function(index, countryCode) {
			flagString += countryCodeToFlagEmoji(countryCode) + " ";
		});
		document.getElementById("item-country-flag").textContent = flagString.trim();

		document.getElementById("item-total-episode").innerHTML = "<b>Total Episodes:</b> " + data.number_of_episodes;
		document.getElementById("item-total-season").innerHTML = "<b>Total Seasons:</b> " + data.number_of_seasons;

		$("#section-season").removeClass("hidden");
		$("#section-revenue").addClass("hidden");
		$("#item-season").html("N/A");

		if (data.seasons.length > 0) {
			$("#item-season").html("");
		}
		$("#season-episode-wrapper").addClass("hidden");
		$("#season-episode-list").html("");

		$.each(data.seasons, function(index, season) {
			createSeasonChip(tvShowId, season);
		});

		// Select the first season row by default so the episode list isn't empty.
		$("#item-season .item-season-chip").first().trigger("click");

		document.getElementById("item-revenue").textContent =
		data.revenue ? `$${data.revenue.toLocaleString()}` : "N/A";

		document.getElementById("item-languages").textContent =
		data.spoken_languages.map(lang => lang.english_name).join(", ") || "N/A";

		if (data?.adult) {
			document.getElementById("item-rating-age").textContent = "Unrated (17+)";
			document.getElementById("item-rating-age").className = "inline-block px-3 py-1 bg-red-600/40 text-[#f8f8ff] text-xs font-bold rounded-full";
		} else {
			document.getElementById("item-rating-age").textContent = "All Ages";
			document.getElementById("item-rating-age").className = "inline-block px-3 py-1 bg-green-600/40 text-[#f8f8ff] text-xs font-bold rounded-full";
		}

		$("#btn-load-more-review").attr("data-ref", "tv");
		$("#btn-load-more-review").attr("data-slug", tvShowId);
		$("#btn-load-more-review").attr("data-image", data.poster_path);
		$("#btn-load-more-review").attr("data-title-name", data.name);
	});

	$.getJSON(baseUrlTmdb+"tv/"+tvShowId+"/external_ids?api_key="+apikey, function(dataId) {
		if(dataId.imdb_id !== null) {
			$.getJSON(baseUrlTmdb+"find/"+dataId.imdb_id+"?api_key="+apikey+"&external_source=imdb_id", function(data) {
				const imageUrl = data.tv_results[0].poster_path == null
						? defaultMovieImage
						: baseImageLoad + data.tv_results[0].poster_path;

				document.getElementById("item-title").textContent = data.tv_results[0].name;
		setDetailHeaderTitle(data.tv_results[0].name);
				document.getElementById("item-release").textContent = convertDate(data.tv_results[0].first_air_date);
				document.getElementById("item-rating").textContent = `${Number((data.tv_results[0].vote_average || 0).toFixed(1))}/10`;
				document.getElementById("item-poster").src = imageUrl;
			});
		}
	});

	$("#item-reviews").html("");

	runReviewList(tvShowId, "tv", "#item-reviews", 1, 3, 150, true, (listReview) => {
		if (listReview.length < 3) {
			$("#load-more-reviews").addClass("hidden")
		} else {
			$("#load-more-reviews").removeClass("hidden")
		}
  	})
}

// Total Seasons chip bar: one pill per season; clicking a chip loads that
// season's episode list via tv/{id}/season/{season_number}.
function createSeasonChip(tvShowId, season) {
	const seasonOrdinal = season.season_number < 1 ? "Specials" : "Season " + season.season_number;

	const $li = $("<li>")
		.addClass("item-season-chip flex-none px-4 py-2 rounded-full text-sm font-medium cursor-pointer transition-all bg-[#363636] text-yellow-400 hover:bg-[#2a2a2a]")
		.attr("data-tv-id", tvShowId)
		.attr("data-season-number", season.season_number)
		.text(seasonOrdinal);

	$("#item-season").append($li);
}

function formatRuntime(minutes) {
	if (!minutes || minutes <= 0) {
		return "";
	}

	const hours = Math.floor(minutes / 60);
	const mins = minutes % 60;

	if (hours > 0) {
		return hours + " hr" + (mins > 0 ? " " + mins + " min" : "");
	}

	return mins + " min";
}

const maxEpisodesShown = 5;
let currentSeasonEpisodes = [];
let currentSeasonLabel = "";

function createEpisodeItem(episode, fallbackStillUrl, targetListId = "#season-episode-list") {
	const stillUrl = episode.still_path == null
		? (fallbackStillUrl || defaultMovieImage)
		: baseStillLoad + episode.still_path;

	const $li = $("<li>").addClass("flex items-center gap-4 bg-white/5 rounded-xl p-2 sm:p-3");

	const $img = $("<img>")
		.attr("src", stillUrl)
		.attr("alt", episode.name)
		.addClass("w-28 h-16 sm:w-36 sm:h-20 object-cover rounded-lg flex-shrink-0");

	const $content = $("<div>").addClass("flex-1 min-w-0");
	const $title = $("<p>").addClass("font-semibold text-[#f8f8ff] truncate")
		.text(episode.episode_number + ". " + episode.name);
	const $overview = $("<p>").addClass("text-sm text-gray-400 truncate")
		.text(episode.overview && episode.overview.length > 0 ? episode.overview : "No overview available");
	$content.append($title, $overview);

	const $runtime = $("<span>").addClass("text-sm text-gray-400 shrink-0 ml-2 whitespace-nowrap")
		.text(formatRuntime(episode.runtime));

	$li.append($img, $content, $runtime);
	$(targetListId).append($li);
}

function getFallbackStillUrl(episodes) {
	const firstAvailableStill = episodes.find(episode => episode.still_path != null);
	return firstAvailableStill ? baseStillLoad + firstAvailableStill.still_path : null;
}

async function runSeasonEpisodes(tvShowId, seasonNumber) {
	const apikey = await decryptString(ciphertext, iv, password);

	$("#season-episode-wrapper").removeClass("hidden");
	$("#season-detail-title").text("Loading...");
	$("#season-episode-list").html("").removeClass("max-h-[480px] overflow-y-auto pr-1");
	$("#load-more-season-episode").addClass("hidden");

	$.getJSON(`${baseUrlTmdb}tv/${tvShowId}/season/${seasonNumber}?api_key=${apikey}`, function(data) {
		const episodes = data.episodes || [];

		currentSeasonEpisodes = episodes;
		currentSeasonLabel = data.name || ("Season " + seasonNumber);

		$("#season-detail-title").text(
			currentSeasonLabel + " (" + episodes.length + " Episode" + (episodes.length === 1 ? "" : "s") + ")"
		);

		const fallbackStillUrl = getFallbackStillUrl(episodes);

		episodes.slice(0, maxEpisodesShown).forEach(episode => {
			createEpisodeItem(episode, fallbackStillUrl, "#season-episode-list");
		});

		if (episodes.length > maxEpisodesShown) {
			$("#load-more-season-episode").removeClass("hidden");
		}
	});
}

async function runDetailCastData(castId, isDisplayOnly = false) {
	if (castId == null) {
		return;
	}

	var hrefMovie = isDisplayOnly ? "#" : "#item-detail";

	const apikey = await decryptString(ciphertext, iv, password);

	$.getJSON(baseUrlTmdb+"person/"+castId+"?api_key="+apikey, function(data) {
		const imageUrl = data.profile_path == null
						? getDefaultCastImage(data.gender)
						: baseImageLoad + data.profile_path;

		let birthAndDeathDay = "N/A";
		if (data.birthday !== null) {
			birthAndDeathDay = data.deathday == null ? convertDate(data.birthday) : convertDate(data.birthday)+" (Passed away at "+convertDate(data.deathday)+")"
		}

		document.getElementById("cast-alias").textContent = data.also_known_as < 1 ? "N/A" : data.also_known_as.join(", ");
		document.getElementById("cast-name").textContent = data.name;
		document.getElementById("cast-place-birth").textContent = data.place_of_birth != null ? data.place_of_birth : "N/A";
		document.getElementById("cast-date-birth").textContent = birthAndDeathDay;
		document.getElementById("cast-poster").src = imageUrl;
		document.getElementById("cast-bg").src = imageUrl;
		document.getElementById("cast-gender").textContent = castGender[data.gender];
		document.getElementById("cast-biodata").textContent = data.biography.length > 0 ? data.biography : "No Biography";

		setCastBanner(data.profile_path, data.gender);

		runCastImages(castId, data.gender);

		if (data.imdb_id != null) {
			$.getJSON(baseUrlTmdb+"find/"+data.imdb_id+"?api_key="+apikey+"&external_source=imdb_id", function(dataImdb) {
				const imageUrl = dataImdb.person_results[0].profile_path == null
						? getDefaultCastImage(dataImdb.person_results[0].gender)
						: baseImageLoad + dataImdb.person_results[0].profile_path;

				document.getElementById("cast-poster").src = imageUrl;
				document.getElementById("cast-name").textContent = dataImdb.person_results[0].name;
				document.getElementById("cast-gender").textContent = castGender[dataImdb.person_results[0].gender];
				setCastBanner(dataImdb.person_results[0].profile_path, dataImdb.person_results[0].gender);

				if (dataImdb.person_results[0].known_for.length > 0) {
					$("#cast-movies").html("");
				}

				$.each(dataImdb.person_results[0].known_for, function(index, item) {
					createItemElementMovieTvShow("cast-movies", item, item.media_type, hrefMovie, true);
				});
			});
		}

		runCastRoles(castId, hrefMovie);
	});
}

// Fills the faint cast backdrop and the photo gallery strip from the person's
// own image gallery.
async function runCastImages(castId, gender) {
	if (castId == null) {
		return;
	}

	const apikey = await decryptString(ciphertext, iv, password);

	$.getJSON(baseUrlTmdb+"person/"+castId+"/images?api_key="+apikey, function(data) {
		const profiles = data.profiles || [];
		const bgUrl = profiles.length > 0 && profiles[0].file_path
			? baseBackdropLoad + profiles[0].file_path
			: getDefaultCastImage(gender);

		document.getElementById("cast-bg").src = bgUrl;

		if (profiles.length > 0) {
			setCastBanner(profiles[0].file_path, gender);
		}

		const section = document.getElementById("section-cast-images");
		const list = document.getElementById("cast-images");
		list.innerHTML = "";

		if (profiles.length < 1) {
			section.classList.add("hidden");
			return;
		}

		section.classList.remove("hidden");

		profiles.forEach(profile => {
			if (!profile.file_path) {
				return;
			}

			const li = document.createElement("li");
			li.className = "flex-none w-28";

			const img = document.createElement("img");
			img.src = baseImageLoad + profile.file_path;
			img.alt = "Cast photo";
			img.className = "rounded-lg shadow-md w-full h-auto cursor-pointer";
			img.addEventListener("click", function () {
				setCastBanner(profile.file_path, gender);
			});

			li.appendChild(img);
			list.appendChild(li);
		});
	});
}

const maxRolesShown = 12;

async function runCastRoles(castId, hrefMovie) {
	const apikey = await decryptString(ciphertext, iv, password);

	$.getJSON(baseUrlTmdb+"person/"+castId+"/movie_credits?api_key="+apikey, function(movieData) {
		$.getJSON(baseUrlTmdb+"person/"+castId+"/tv_credits?api_key="+apikey, function(tvData) {
			const roles = (movieData.cast || [])
				.map(item => ({ ...item, media_type: "movie" }))
				.concat((tvData.cast || []).map(item => ({ ...item, media_type: "tv" })))
				.sort((a, b) => (b.popularity || 0) - (a.popularity || 0))
				.slice(0, maxRolesShown);

			$("#cast-roles").html(roles.length > 0 ? "" : "N/A");

			roles.forEach(role => {
				createItemElementMovieTvShow("cast-roles", role, role.media_type, hrefMovie, true);
			});
		});
	});
}

// How long ago an ISO date string was, e.g. "2 days ago". Computed client-side
// from the review's own timestamp (TMDB doesn't provide a pre-formatted one).
function timeAgo(dateString) {
	if (!dateString) {
		return "";
	}

	const diffSec = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
	const units = [
		["year", 31536000], ["month", 2592000], ["day", 86400],
		["hour", 3600], ["minute", 60]
	];

	for (const [label, secondsInUnit] of units) {
		const value = Math.floor(diffSec / secondsInUnit);
		if (value >= 1) {
			return value + " " + label + (value > 1 ? "s" : "") + " ago";
		}
	}

	return "Just now";
}

function createElementReviewList(listReview, parentList, maxItem, maxCommentLength, addReadMoreButton) {
	const takeOnly = listReview
					.sort(() => Math.random() - 0.5)
					.slice(0, maxItem);

	takeOnly.forEach(function(data) {
		const imageUrl = data.author_details.avatar_path == null
			? "https://i1.sndcdn.com/avatars-000245472345-2odmx5-t240x240.jpg"
			: baseImageLoad + data.author_details.avatar_path;

		const $li = $('<li>')
		.addClass('list-review-card bg-[#1b1b1b] rounded-xl p-4 flex gap-4 shadow cursor-pointer hover:bg-white/5 transition-all')
		.attr('data-review-id', data.id);

		const $img = $('<img>')
		.attr('src', imageUrl)
		.attr('alt', 'Reviewer Photo')
		.addClass('w-20 h-28 sm:w-24 sm:h-32 object-cover rounded-lg flex-shrink-0');

		const $content = $('<div>').addClass('flex-1 min-w-0');

		const $name = $('<h3>').addClass('text-lg font-bold text-[#f8f8ff] truncate')
		.text(data.author_details.name || ("@" + data.author_details.username));

		const $meta = $('<div>').addClass('flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-gray-400 mt-1 mb-2');
		$meta.append(
			$('<span>').addClass('flex items-center gap-1 text-yellow-400 font-semibold').html(
				'<i class="fas fa-star"></i> ' + (data.author_details.rating != null ? data.author_details.rating + "/10" : "No Rating")
			),
			$('<span>').text('by ' + (data.author_details.username || "Anonymous")),
			$('<span>').text("•"),
			$('<span>').text(timeAgo(data.updated_at))
		);

		var longReview = truncateLongTitle(data.content, maxCommentLength);

		const $review = $('<p>').addClass('text-gray-300 text-sm whitespace-pre-wrap break-words')
		.html(longReview);

		if (addReadMoreButton && longReview.trim().endsWith("...")) {
			$review.append(
				$('<span>').text(data.content).addClass('hidden review-full-text'),
				$('<span>').addClass('text-yellow-400 hover:underline cursor-pointer ml-1 font-semibold whitespace-nowrap review-read-more')
					.html('Read More <i class="fas fa-chevron-right text-xs"></i>')
			)
		}

		$content.append($name, $meta, $review);
		$li.append($img, $content);

		$(parentList).append($li);
	});
}

function createElementReviewHome() {
	const container = document.createElement("div");
	container.addClass("relative w-full h-64 bg-gray-100");

	const items = [
		{ text: "1", class: "absolute top-0 left-0 bg-red-500 text-[#f8f8ff] p-4 z-10" },
		{ text: "2", class: "absolute top-8 left-8 bg-blue-500 text-[#f8f8ff] p-4 z-20" },
		{ text: "3", class: "absolute top-16 left-16 bg-green-500 text-[#f8f8ff] p-4 z-30" }
	];

	items.forEach(item => {
		const div = document.createElement("div");
		div.className = item.class;
		div.textContent = item.text;
		container.appendChild(div);
	});
}

// Maps an item's genre_ids (TMDB credits/known_for responses only carry ids,
// not full genre objects) to names, using the already-loaded movieGenre/tvGenre lists.
function getGenreNamesForItem(item, displayType) {
	if (!item.genre_ids || item.genre_ids.length < 1) {
		return [];
	}

	const genreList = displayType === "tv" ? tvGenre : movieGenre;
	return item.genre_ids
		.map(id => genreList.find(genre => genre.id === id))
		.filter(genre => genre != null)
		.map(genre => genre.name);
}

function createItemElementMovieTvShow(parentName, item, displayType, hrefDestination = "#item-detail", showGenreChips = false) {
	const imageUrl = item['poster_path'] == null
					? defaultMovieImage
					: baseImageLoad + item['poster_path'];

	const name = item['title'] || item['name'];

	const li = document.createElement("li");
	li.className = "list-tv-movie flex flex-col items-center justify-center text-center pt-4 pb-4";
	li.setAttribute("data-slug", item["id"]);
	li.setAttribute("data-ref", displayType);

	const link = document.createElement("a");
	link.href = hrefDestination;
	link.className = "relative";

	const img = document.createElement("img");
	img.alt = "Poster";
	img.className = "poster-images";
	img.src = imageUrl;
	link.appendChild(img);

	if (item["adult"]) {
		const badge = document.createElement("span");
		badge.textContent = "17+";
		badge.className = "absolute top-2 left-2 bg-red-600 text-[#f8f8ff] text-xs font-bold px-2 py-1 rounded";
		link.appendChild(badge);
	}

	li.appendChild(link);
	li.appendChild(document.createElement("br"));

	if (showGenreChips) {
		const genreNames = getGenreNamesForItem(item, displayType);
		if (genreNames.length > 0) {
			const genreBar = document.createElement("div");
			genreBar.className = "flex flex-wrap gap-1 justify-center mb-1";

			genreNames.slice(0, 2).forEach(genreName => {
				const chip = document.createElement("span");
				chip.className = "px-2 py-0.5 bg-[#363636] text-yellow-400 rounded-full text-[10px] font-medium";
				chip.textContent = genreName;
				genreBar.appendChild(chip);
			});

			li.appendChild(genreBar);
		}
	}

	const title = document.createElement("p");
	title.className = "list-item-title";
	title.innerHTML = "<b>Title : </b>" + truncateLongTitle(name, 30);
	li.appendChild(title);

	const rating = document.createElement("p");
	rating.innerHTML = "<b>Rating : </b>⭐ " + Number((item["vote_average"] || 0).toFixed(1)) + "/10";
	li.appendChild(rating);

	const language = document.createElement("p");
	language.textContent = languageCode(item["original_language"]);
	li.appendChild(language);

	document.getElementById(parentName).appendChild(li);

}

function createItemElementCast(item, displayType, hrefDestination = "#item-cast") {
	const photoCast = item["profile_path"] == null
						? defaultActorImage
						: baseImageLoad + item["profile_path"];

	const $li = $("<li>")
	.addClass("list-cast flex flex-col items-center justify-center text-center py-4")
	.attr("data-ref", displayType)
	.attr("data-slug", item["id"]);

	const $a = $("<a>").attr("href", hrefDestination);

	const $img = $("<img>")
	.addClass("poster-images-small")
	.attr("alt", "Poster")
	.attr("src", photoCast);

	const $title = $("<p>")
	.addClass("list-item-title")
	.html("<b>" + truncateLongTitle(item["name"], 30) + "</b>");

	const $character = $("<p>").text("Played as " + truncateLongTitle(item["character"], 30));

	$a.append($img);
	$li.append($a, "<br>", $title, $character);

	$("#item-casts").append($li);
}

function createItemElementProduction(company) {
	const logoUrl = company["logo_path"] == null
						? defaultCompanyLogo
						: baseImageLoad + company["logo_path"];

	const $li = $("<li>")
	.addClass("list-cast flex flex-col items-center justify-center text-center py-4");

	const $img = $("<img>")
	.addClass("poster-images-small")
	.attr("alt", company["name"] + " Logo")
	.attr("src", logoUrl);

	const $title = $("<p>")
	.addClass("list-item-title")
	.html("<b>" + truncateLongTitle(company["name"], 30) + "</b>");

	$li.append($img, "<br>", $title);

	$("#item-production").append($li);
}

function createElementDataLoading(parentName) {
	const container = document.querySelector(parentName);
	container.innerHTML = "";

	// Wrapper container
	const wrapper = document.createElement("div");
	wrapper.className = "flex flex-col items-center justify-center text-center py-12";

	// Spinner (Tailwind-style animation)
	const spinner = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	spinner.setAttribute("class", "animate-spin w-12 h-12 text-[#f8f8ff] mb-4");
	spinner.setAttribute("fill", "none");
	spinner.setAttribute("viewBox", "0 0 24 24");
	spinner.setAttribute("xmlns", "http://www.w3.org/2000/svg");

	const spinnerPath = document.createElementNS("http://www.w3.org/2000/svg", "circle");
	spinnerPath.setAttribute("class", "opacity-25");
	spinnerPath.setAttribute("cx", "12");
	spinnerPath.setAttribute("cy", "12");
	spinnerPath.setAttribute("r", "10");
	spinnerPath.setAttribute("stroke", "currentColor");
	spinnerPath.setAttribute("stroke-width", "4");

	const spinnerArc = document.createElementNS("http://www.w3.org/2000/svg", "path");
	spinnerArc.setAttribute("class", "opacity-75");
	spinnerArc.setAttribute("fill", "currentColor");
	spinnerArc.setAttribute("d", "M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z");

	spinner.appendChild(spinnerPath);
	spinner.appendChild(spinnerArc);

	// Heading: "Loading..."
	const heading = document.createElement("h2");
	heading.className = "text-lg font-semibold text-[#f8f8ff]";
	heading.textContent = "Loading...";

	// Optional paragraph
	const paragraph = document.createElement("p");
	paragraph.className = "text-sm text-[#f8f8ff]";
	paragraph.textContent = "Please wait while we fetch your data.";

	wrapper.appendChild(spinner);
	wrapper.appendChild(heading);
	wrapper.appendChild(paragraph);

	container.appendChild(wrapper);
}

function createElementDataNotFound(parentName, textTitle = "No Data Found", textContent = "We couldn’t find what you’re looking for.") {
	const container = document.querySelector(parentName);
	container.innerHTML = "";

	const wrapper = document.createElement("div");
	wrapper.className = "flex flex-col items-center justify-center text-center py-12";

	// Create SVG
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	svg.setAttribute("class", "w-16 h-16 text-[#f8f8ff] mb-4");
	svg.setAttribute("fill", "none");
	svg.setAttribute("stroke", "currentColor");
	svg.setAttribute("stroke-width", "1.5");
	svg.setAttribute("viewBox", "0 0 24 24");

	const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
	path.setAttribute("stroke-linecap", "round");
	path.setAttribute("stroke-linejoin", "round");
	path.setAttribute("d", "M12 14v2m0-6.75V12m9 0a9 9 0 11-18 0 9 9 0 0118 0z");

	svg.appendChild(path);

	const heading = document.createElement("h2");
	heading.className = "text-lg font-semibold text-[#f8f8ff]";
	heading.textContent = textTitle;

	const paragraph = document.createElement("p");
	paragraph.className = "text-sm text-[#f8f8ff]";
	paragraph.textContent = textContent;

	wrapper.appendChild(svg);
	wrapper.appendChild(heading);
	wrapper.appendChild(paragraph);

	container.appendChild(wrapper);
}

function getExternalDetailPageUrl(type, id) {
	if (isLocalEnv) {
		return getBaseUrl().replace("index.html", "")+"detail/index.html?type="+type+"&id="+id;
	} else {
		return getBaseUrl()+"detail/"+type+"/"+id;
	}
}

function getBaseUrl() {
	if (isLocalEnv) {
		return $.mobile.path.documentBase.pathname;
	} else {
		return baseUrl;
	}
}

function convertIsoString(isoString) {
	const date = new Date(isoString);

	const options = { day: '2-digit', month: 'short', year: 'numeric' };
	const formattedDate = date.toLocaleDateString('en-GB', options);
	const forrmattedTime = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

	return formattedDate+" "+forrmattedTime;
}

function convertDate(input) {
	const date = new Date(input);

	const formatted = date.toLocaleDateString('en-GB', {
		day: '2-digit',
		month: 'short',
		year: 'numeric'
	});

	return formatted
}

function autoScroll(parentName = "", pixelPerFrame = 1) {
  if (parentName != "") {
	const parent = document.getElementById(parentName);
	if (!parent) return;

	parent.scrollLeft += pixelPerFrame;

	if (parent.scrollLeft >= parent.scrollWidth - parent.clientWidth) {
		parent.scrollLeft = 0;
	}

	requestAnimationFrame(() => autoScroll(parentName, pixelPerFrame));
  }
}