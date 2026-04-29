<?php
/*
Plugin Name: Copyable Anchor Links
Description: Automatically adds copyable anchor links to header tags in elements with class "cal-linkable".
Version: 1.2.0
Author: Samuel Hilson
Author URI: Your Website URL
License: GPL2+
License URI: https://www.gnu.org/licenses/gpl-2.0.html
*/

define( 'CAL_VERSION', '1.2.0' );

/**
 * Get the block names that can enable copyable anchor links.
 *
 * @return string[]
 */
function cal_get_linkable_block_names() {
    return array( 'core/group', 'core/columns', 'core/column' );
}

/**
 * Enqueue the scripts and styles
 *
 * @return void
 */
function cal_enqueue_scripts() {
    wp_enqueue_style( 'dashicons' );
    wp_enqueue_script( 'copyable-anchor-links', plugin_dir_url( __FILE__ ) . 'js/copyable-anchor-links.js', array( 'jquery' ), CAL_VERSION, true );
    wp_enqueue_style( 'copyable-anchor-links', plugin_dir_url( __FILE__ ) . 'css/copyable-anchor-links.css', array(), CAL_VERSION );
}
add_action( 'wp_enqueue_scripts', 'cal_enqueue_scripts' );

/**
 * Enqueue the block editor controls.
 *
 * @return void
 */
function cal_enqueue_block_editor_assets() {
    wp_enqueue_script(
        'copyable-anchor-links-editor',
        plugin_dir_url( __FILE__ ) . 'js/copyable-anchor-links-editor.js',
        array(
            'wp-block-editor',
            'wp-blocks',
            'wp-components',
            'wp-compose',
            'wp-element',
            'wp-hooks',
            'wp-i18n',
        ),
        CAL_VERSION,
        true
    );
}
add_action( 'enqueue_block_editor_assets', 'cal_enqueue_block_editor_assets' );

/**
 * Register the copyable anchor link attribute for supported blocks.
 *
 * @param array  $args       Block type registration arguments.
 * @param string $block_type Block type name.
 * @return array
 */
function cal_register_linkable_block_attribute( $args, $block_type ) {
    if ( ! in_array( $block_type, cal_get_linkable_block_names(), true ) ) {
        return $args;
    }

    if ( ! isset( $args['attributes'] ) || ! is_array( $args['attributes'] ) ) {
        $args['attributes'] = array();
    }

    $args['attributes']['calLinkable'] = array(
        'type'    => 'boolean',
        'default' => false,
    );

    $args['attributes']['calAnchorMode'] = array(
        'type'    => 'string',
        'default' => 'simple',
    );

    return $args;
}
add_filter( 'register_block_type_args', 'cal_register_linkable_block_attribute', 10, 2 );

/**
 * Add the cal-linkable class to supported blocks when enabled.
 *
 * @param string $block_content Rendered block content.
 * @param array  $block         Parsed block data.
 * @return string
 */
function cal_add_linkable_class_to_block( $block_content, $block ) {
    if ( empty( $block['blockName'] ) || ! in_array( $block['blockName'], cal_get_linkable_block_names(), true ) ) {
        return $block_content;
    }

    if ( empty( $block['attrs']['calLinkable'] ) ) {
        return $block_content;
    }

    if ( ! class_exists( 'WP_HTML_Tag_Processor' ) ) {
        return $block_content;
    }

    $processor = new WP_HTML_Tag_Processor( $block_content );

    if ( ! $processor->next_tag() ) {
        return $block_content;
    }

    $processor->add_class( 'cal-linkable' );

    if ( isset( $block['attrs']['calAnchorMode'] ) && 'hierarchical' === $block['attrs']['calAnchorMode'] ) {
        $processor->set_attribute( 'data-cal-anchor-mode', 'hierarchical' );
    }

    return $processor->get_updated_html();
}
add_filter( 'render_block', 'cal_add_linkable_class_to_block', 10, 2 );
