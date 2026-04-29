const CAL_HEADING_SELECTOR = "h1, h2, h3, h4, h5, h6";
const CAL_HIERARCHICAL_MODE = "hierarchical";
const CAL_MAX_ID_LENGTH = 100;
const CAL_PARENT_WORD_LIMIT = 4;
const CAL_HEADING_WORD_LIMIT = 10;

/**
 * Generate a sanitized ID from the header text
 * @param {string} text
 * @returns {string}
 */
function generateIdFromText(text) {
  const sanitizedText = sanitizeTitleWithDashes(text);
  return limitAnchorId(sanitizedText, CAL_MAX_ID_LENGTH);
}

/**
 * Sanitize text using WordPress' sanitize_title_with_dashes() function
 * @param {string} text
 * @returns {string}
 */
function sanitizeTitleWithDashes(text) {
  // Assuming you're working within a WordPress environment
  if (typeof window.wp !== 'undefined' && typeof window.wp.sanitize !== 'undefined') {
    return window.wp.sanitize.titleWithDashes(text);
  }

  // Fallback to a basic implementation if WordPress function is not available
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

/**
 * Limit an anchor ID and trim trailing separators
 * @param {string} id
 * @param {number} maxLength
 * @returns {string}
 */
function limitAnchorId(id, maxLength) {
  return (id || '').substring(0, maxLength).replace(/[-_]+$/g, '');
}

/**
 * Build a map of IDs already present on the page
 * @returns {Object}
 */
function collectUsedIds() {
  var usedIds = Object.create(null);

  jQuery('[id]').each(function () {
    if (this.id) {
      usedIds[this.id] = true;
    }
  });

  return usedIds;
}

/**
 * Reserve a unique anchor ID, adding a numeric suffix when needed
 * @param {string} id
 * @param {Object} usedIds
 * @returns {string}
 */
function reserveUniqueAnchorId(id, usedIds) {
  var baseId = limitAnchorId(id, CAL_MAX_ID_LENGTH) || 'heading';
  var uniqueId = baseId;
  var suffixIndex = 2;

  while (usedIds[uniqueId]) {
    var suffix = '-' + suffixIndex;
    uniqueId = limitAnchorId(baseId, CAL_MAX_ID_LENGTH - suffix.length) + suffix;
    suffixIndex++;
  }

  usedIds[uniqueId] = true;

  return uniqueId;
}

/**
 * Get a heading's text without any generated anchor link text
 * @param {Object} $header
 * @returns {string}
 */
function getHeaderText($header) {
  var $headerClone = $header.clone();
  $headerClone.find('.cal-anchor-link').remove();
  return $headerClone.text();
}

/**
 * Get the numeric level from a heading element
 * @param {HTMLElement} header
 * @returns {number}
 */
function getHeaderLevel(header) {
  return parseInt(header.tagName.substring(1), 10);
}

/**
 * Cut text at the first hierarchy delimiter
 * @param {string} text
 * @returns {string}
 */
function cutTextAtHierarchyDelimiter(text) {
  var colonIndex = text.indexOf(':');
  var periodIndex = text.indexOf('.');
  var endIndex = -1;

  if (colonIndex !== -1 && periodIndex !== -1) {
    endIndex = Math.min(colonIndex, periodIndex);
  } else if (colonIndex !== -1) {
    endIndex = colonIndex;
  } else if (periodIndex !== -1) {
    endIndex = periodIndex;
  }

  return (endIndex === -1 ? text : text.substring(0, endIndex)).trim();
}

/**
 * Limit text to a word count
 * @param {string} text
 * @param {number} wordLimit
 * @returns {string}
 */
function limitWords(text, wordLimit) {
  return text.trim().split(/\s+/).filter(Boolean).slice(0, wordLimit).join(' ');
}

/**
 * Generate one sanitized segment for a hierarchical anchor ID
 * @param {string} text
 * @param {number} wordLimit
 * @returns {string}
 */
function generateHierarchicalSegment(text, wordLimit) {
  return sanitizeTitleWithDashes(limitWords(cutTextAtHierarchyDelimiter(text), wordLimit));
}

/**
 * Find the nearest previous parent heading text for a heading level
 * @param {Object} headingStack
 * @param {number} level
 * @returns {string}
 */
function findParentHeaderText(headingStack, level) {
  for (var parentLevel = level - 1; parentLevel >= 1; parentLevel--) {
    if (headingStack[parentLevel]) {
      return headingStack[parentLevel];
    }
  }

  return '';
}

/**
 * Track the current heading and clear child levels
 * @param {Object} headingStack
 * @param {number} level
 * @param {string} text
 */
function updateHeadingStack(headingStack, level, text) {
  headingStack[level] = text;

  for (var childLevel = level + 1; childLevel <= 6; childLevel++) {
    delete headingStack[childLevel];
  }
}

/**
 * Generate a hierarchical ID from parent and current heading text
 * @param {string} headerText
 * @param {string} parentText
 * @returns {string}
 */
function generateHierarchicalIdFromText(headerText, parentText) {
  var headerSegment = generateHierarchicalSegment(headerText, CAL_HEADING_WORD_LIMIT);
  var parentSegment = parentText ? generateHierarchicalSegment(parentText, CAL_PARENT_WORD_LIMIT) : '';
  var id = parentSegment && headerSegment ? parentSegment + '_' + headerSegment : headerSegment;

  return limitAnchorId(id, CAL_MAX_ID_LENGTH);
}

/**
 * Get headings that belong to this container rather than a nested linkable container
 * @param {Object} $container
 * @returns {Object}
 */
function getContainerHeaders($container) {
  return $container.find(CAL_HEADING_SELECTOR).filter(function () {
    return jQuery(this).closest('.cal-linkable')[0] === $container[0];
  });
}

/**
 * Display a toast message
 * @param {string} message
 * @param {string} type
 */
function displayToast(message, type) {
  // Create a toast container
  var toastContainer = jQuery('<div class="cal-toast-container"></div>');

  // Create the toast element
  var toast = jQuery('<div class="cal-toast ' + type + '">' + message + '</div>');

  // Append the toast to the container
  toastContainer.append(toast);

  // Append the container to the body
  jQuery('body').append(toastContainer);

  toast.css({ visibility: 'visible' })
  // Show the toast with animation
  toast.animate({ opacity: 1 }, 300, function () {
    // Delay for a few seconds and then fade out
    setTimeout(function () {
      toast.animate({ opacity: 0 }, 300, function () {
        // Remove the toast from the DOM
        toast.css({ opacity: 0, visibility: 'hidden' })
        toastContainer.remove();
      });
    }, 3000); // Adjust the delay as needed
  });
}

/**
 * Add anchor links to headers that are children of the .cal-linkable element
 */
function addAnchorsToHeaders() {
  var usedIds = collectUsedIds();

  jQuery(".cal-linkable").each(function () {
    var $container = jQuery(this);
    var anchorMode = $container.attr('data-cal-anchor-mode') === CAL_HIERARCHICAL_MODE ? CAL_HIERARCHICAL_MODE : 'simple';
    var headingStack = Object.create(null);

    getContainerHeaders($container).each(function () {
      var $header = jQuery(this);
      var headerText = getHeaderText($header);
      var headerHash = generateIdFromText(headerText);
      var existingId = $header.attr('id');
      var $anchor = jQuery("<a>", {
        class: "cal-anchor-link",
        title: "Click to Copy",
      });

      if (anchorMode === CAL_HIERARCHICAL_MODE) {
        var headerLevel = getHeaderLevel(this);
        var parentText = findParentHeaderText(headingStack, headerLevel);
        headerHash = generateHierarchicalIdFromText(headerText, parentText);
        updateHeadingStack(headingStack, headerLevel, headerText);
      }

      if (existingId) {
        delete usedIds[existingId];
      }

      headerHash = reserveUniqueAnchorId(headerHash, usedIds);

      $header.attr("id", headerHash);
      $anchor.attr("href", "#" + headerHash);
      $header.prepend($anchor);

      $anchor.click(function (e) {
        e.preventDefault();
        var link = window.location.href.split("#")[0] + "#" + headerHash;

        // Copy the full link to the clipboard using the Clipboard API
        navigator.clipboard
          .writeText(link)
          .then(function () {
            $anchor.addClass("cal-link-copied");
            setTimeout(function () {
              $anchor.removeClass("cal-link-copied");
            }, 2000);

            // Display toast message when link is copied
            displayToast("Link copied to clipboard!", "success");
          })
          .catch(function (error) {
            console.error("Failed to copy link:", error);
          });

        // Update the URL with the anchor
        history.pushState(null, null, "#" + headerHash);

        // Scroll to the anchor
        var offset = $header.offset().top;
        scrollToOffset(offset);
      });
    });
  });
}

/**
 * Adjust the offset to give some space from the top bar
 * @param {number} offset
 */
function scrollToOffset(offset) {
  var offsetAdjustment = 110;
  jQuery('html, body').animate(
    {
      scrollTop: offset - offsetAdjustment,
    },
    500
  );
}

/**
 * Scroll to the anchor on page load if the URL contains a hash
 */
function scrollToAnchorOnLoad() {
  var hash = window.location.hash;
  if (hash) {
    var $targetHeader = jQuery(hash);
    if ($targetHeader.length) {
      var offset = $targetHeader.offset().top;
      scrollToOffset(offset);
    }
  }
}

jQuery(document).ready(function () {
  addAnchorsToHeaders();
  scrollToAnchorOnLoad();
});
