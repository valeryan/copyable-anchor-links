(function (wp) {
  if (!wp || !wp.hooks || !wp.compose || !wp.element || !wp.blockEditor || !wp.components || !wp.i18n) {
    return;
  }

  const { addFilter } = wp.hooks;
  const { createHigherOrderComponent } = wp.compose;
  const { createElement, Fragment } = wp.element;
  const { InspectorControls } = wp.blockEditor;
  const { PanelBody, SelectControl, ToggleControl } = wp.components;
  const { __ } = wp.i18n;
  const supportedBlocks = ["core/group", "core/columns", "core/column"];

  function isSupportedBlock(name) {
    return supportedBlocks.indexOf(name) !== -1;
  }

  function addLinkableAttribute(settings, name) {
    if (!isSupportedBlock(name)) {
      return settings;
    }

    return {
      ...settings,
      attributes: {
        ...settings.attributes,
        calLinkable: {
          type: "boolean",
          default: false,
        },
        calAnchorMode: {
          type: "string",
          default: "simple",
        },
      },
    };
  }

  const withCopyableAnchorControls = createHigherOrderComponent((BlockEdit) => {
    return (props) => {
      if (!isSupportedBlock(props.name)) {
        return createElement(BlockEdit, props);
      }

      const { attributes, setAttributes, isSelected } = props;

      return createElement(
        Fragment,
        null,
        createElement(BlockEdit, props),
        isSelected &&
          createElement(
            InspectorControls,
            null,
            createElement(
              PanelBody,
              {
                title: __("Copyable Anchor Links", "cal"),
                initialOpen: true,
              },
              createElement(ToggleControl, {
                label: __("Enable header links", "cal"),
                checked: !!attributes.calLinkable,
                onChange: (calLinkable) => setAttributes({ calLinkable }),
              }),
              !!attributes.calLinkable &&
                createElement(SelectControl, {
                  label: __("Anchor mode", "cal"),
                  value: attributes.calAnchorMode || "simple",
                  options: [
                    {
                      label: __("Simple", "cal"),
                      value: "simple",
                    },
                    {
                      label: __("Hierarchical", "cal"),
                      value: "hierarchical",
                    },
                  ],
                  onChange: (calAnchorMode) => setAttributes({ calAnchorMode }),
                })
            )
          )
      );
    };
  }, "withCopyableAnchorControls");

  addFilter(
    "blocks.registerBlockType",
    "copyable-anchor-links/linkable-attribute",
    addLinkableAttribute
  );

  addFilter(
    "editor.BlockEdit",
    "copyable-anchor-links/copyable-anchor-controls",
    withCopyableAnchorControls
  );
})(window.wp);
