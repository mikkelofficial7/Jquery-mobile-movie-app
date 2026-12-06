$(document).ready(function () {
  // Clean URLs use a path ("/now-playing"), not a hash. Derive the matching
  // menu href ("#now-playing"; home -> "#main") from the current pathname.
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').split('/')[0];
  const hash = '#' + (path || 'main');

  $('#side-menu ul li.menu-item a[href]').each(function () {
    const linkHref = $(this).attr('href');
    if (linkHref === hash) {
      $('#side-menu li').removeClass('active');
      $(this).parent().addClass('active');
    }
  });
});


(function($){
  const navWidth = "185px";

  $.fn.slideMenu = function(options) {
    options = $.extend({
      duration: 500,
      easing: 'linear'
    }, options);
    
    return this.each(function() {
      var obj = $(this);
      var menuStatus = false;

      // Toggle Menu Button
      $(document).on('click', 'a.showMenu', function(e) {
        e.preventDefault();
        if (!menuStatus) {
          // Behind the content while sliding (reveal effect)...
          $('#side-menu').css({ 'visibility': 'visible', 'z-index': -1 });
          $('.ui-page-active').animate({
            marginLeft: navWidth
          }, options.duration, options.easing, function() {
            menuStatus = true;
            // ...then bring it on top once fully open so its items are clickable.
            $('#side-menu').css('z-index', 1000);
          });

          $('.overlapping-bg').animate({
            marginLeft: navWidth
          }, options.duration, options.easing);

        } else {
          // Back behind the content while sliding closed.
          $('#side-menu').css('z-index', -1);
          $('.ui-page-active').animate({
            marginLeft: '0px'
          }, options.duration, options.easing, function() {
            menuStatus = false;
            // Hide it once closed, otherwise it lingers over the left of the page.
            $('#side-menu').css('visibility', 'hidden');
          });

          $('.overlapping-bg').animate({
            marginLeft: '0px'
          }, options.duration, options.easing);
        }
      });

      // Intercept menu link clicks
      $(document).on('click', '#side-menu li a', function(e) {
        var $link = $(this);
        var target = $link.attr('href');
        var transition = $link.data('transition') || 'none';

        // Only intercept internal page transitions
        if (target && target.startsWith('#')) {
          e.preventDefault();

          $('#side-menu li').removeClass('active');
          $link.parent().addClass('active');

          // Put the sidebar behind so the page visibly slides over it (clean close)...
          $('#side-menu').css('z-index', -1);

          $('.overlapping-bg').animate({
            marginLeft: '0px'
          }, options.duration, options.easing);

          // ...then navigate only after the close animation finishes.
          $('.ui-page-active').animate({
            marginLeft: '0px'
          }, options.duration, options.easing, function() {
            menuStatus = false;
            $('#side-menu').css('visibility', 'hidden');
            $.mobile.changePage(target, {
              transition: transition
            });
          });
        }
      });

      // Close the sidebar before navigating to ANY page (e.g. detail/cast/review
      // reached by clicking a poster while the menu is open), so it never sticks open.
      $(document).on('pagebeforechange', function() {
        if (menuStatus) {
          menuStatus = false;
          $('.ui-page-active').stop(true, true).css('marginLeft', '0px');
          $('.overlapping-bg').stop(true, true).css('marginLeft', '0px');
          $('#side-menu').css({ 'visibility': 'hidden', 'z-index': -1 });
        }
      });

      // Intercept button inside active/current page
      $(document).on('click', '.btn-inside-movie', function(e) {
        var $link = $("#section-inside-movie a");
        var target = $link.attr('href');
        var transition = $link.data('transition') || 'none';

        // Only intercept internal page transitions
        if (target && target.startsWith('#')) {
          e.preventDefault();

          $('#side-menu li').removeClass('active');

          $('#side-menu li a').each(function() {
            const href = $(this).attr('href');
            if (href === target) {
              $(this).parent().addClass('active');
            }
          });

          $('.overlapping-bg').animate({
            marginLeft: '0px'
          }, options.duration, options.easing);

          $('.ui-page-active').animate({
            marginLeft: '0px'
          }, options.duration, options.easing, function() {
            menuStatus = false;
            $('#side-menu').css('visibility', 'hidden');
            $.mobile.changePage(target, {
              transition: transition
            });
          });
        }
      });

      $(document).on('click', '.btn-inside-tv', function(e) {
        var $link = $("#section-inside-tv a");
        var target = $link.attr('href');
        var transition = $link.data('transition') || 'none';

        // Only intercept internal page transitions
        if (target && target.startsWith('#')) {
          e.preventDefault();

          $('#side-menu li').removeClass('active');

          $('#side-menu li a').each(function() {
            const href = $(this).attr('href');
            if (href === target) {
              $(this).parent().addClass('active');
            }
          });

          $('.overlapping-bg').animate({
            marginLeft: '0px'
          }, options.duration, options.easing);

          $('.ui-page-active').animate({
            marginLeft: '0px'
          }, options.duration, options.easing, function() {
            menuStatus = false;
            $('#side-menu').css('visibility', 'hidden');
            $.mobile.changePage(target, {
              transition: transition
            });
          });
        }
      });

      // Logout handler
      $(document).on('click', '.item-logout', function(e) {
        $('#side-menu li').removeClass('active');
        $('.ui-page-active').animate({
          marginLeft: '0px'
        }, options.duration, options.easing, function() {
          menuStatus = false;
          $('#side-menu').css({
            'visibility': 'hidden',
            'marginTop': $(window).scrollTop()
          });
        });

        $('.overlapping-bg').animate({
            marginLeft: '0px'
          }, options.duration, options.easing);
      });

      // Scroll handler
      $(document).on('click', '#btn-up', function() {
        $('#side-menu').css('marginTop', $(window).scrollTop(10));
      });
    });

    // Swipe gestures
    // $(document).on('swipeleft', '.pages', function(e) {
    //   if (menuStatus) {
    //     $('.ui-page-active').animate({
    //       marginLeft: '0px'
    //     }, options.duration, options.easing, function() {
    //       menuStatus = false;
    //       $('#side-menu').css('marginTop', $('#side-menu').scrollTop());
    //     });
    //   }
    // });

    // $(document).on('swiperight', '.pages', function(e) {
    //   if (!menuStatus) {
    //     $('#side-menu').css('marginTop', $(window).scrollTop());
    //     $('#side-menu').css('visibility', 'visible');
    //     $('.ui-page-active').animate({
    //       marginLeft: '165px'
    //     }, options.duration, options.easing, function() {
    //       menuStatus = true;
    //     });
    //   }
    // });
  };
})(jQuery);
