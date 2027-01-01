/* LOWiSPIKE: the food pictures (1 Jan 2027). The owner: "the images that you're using, they suck. Don't use them ever again. Remove them
   all and generate new ones." The painted set is gone from the app. This is the one place where the new ones come in: a picture is a file
   fy-img/<id>.webp, its id stands in HAVE, and every screen that shows a dish finds it. What is not in HAVE has no picture: the screens
   then show the dish without one, never a wrong one. The list, the look and how they arrive: docs/FOOD-PICTURES.md. */
(function (root, make) { const o = make(); if (typeof module === 'object' && module.exports) module.exports = o; if (root && root.document) { root.LowiFoodPics = o; try { if (typeof FOOD_IMG !== 'undefined') Object.assign(FOOD_IMG, o.table()); } catch (e) { } } })(typeof window !== 'undefined' ? window : null, function () { // eslint-disable-line no-undef
    'use strict';
    /* the first 30, 1 Jan 2027 */
    const HAVE = ['airfries', 'apancakes', 'bolo', 'bread', 'breadtop', 'broc', 'burger', 'burgerwaffle', 'cfried', 'chili', 'cocoaquark', 'coconut', 'curry', 'doenerbox', 'eggs', 'fizz', 'froyo', 'jollof', 'konjac', 'kontomire', 'lemonwater', 'nuggets', 'pizza', 'quark', 'rolls', 'salmon', 'snackbox', 'taco', 'waffle', 'yobowl'];
    /* the recipe ids the app had before -> the new picture of the same dish */
    const OLD = {
        m_bolognese: 'bolo', m_broetchen: 'rolls', m_burrito: 'burrito', m_chili: 'chili', m_doener: 'doenerhome', m_eggtoast: 'eggs', m_friedrice: 'cfried', m_fries: 'airfries', m_porridge: 'chia', m_ramen: 'konjac', m_schnitzel: 'schnitzel', m_burger: 'burger',
        m_pizza: 'pizza', m_lasagne: 'lasagne', m_pesto: 'pesto', m_curryrice: 'curry', m_padthai: 'padthai', m_sushi: 'sushi', m_bratwurst: 'patties', m_bakedpotato: 'steakcauli', m_risotto: 'risotto', m_couscous: 'tabb', m_fishchips: 'fishpan', m_currywurst: 'currywurst', m_nuggets: 'strips', m_falafel: 'falafel', m_lahmacun: 'lahma', m_hotdog: 'hotdog', m_brezel: 'obatzda', m_granola: 'crunch', m_pancakes: 'apancakes',
        rb_cucumber_mint_sparkling_water: 'fizz', rb_cold_coffee_cream_float: 'icedlatte', rb_iced_matcha_lime_water: 'matcha', rb_iced_cardamom_spice_tea: 'chai', rb_frischkaese_cheesecake_jars: 'cheesecake', rb_frozen_yogurt_berry_bark: 'bark', rb_strawberry_skyr_freeze_pops: 'pops', rb_espresso_cottage_cream_cups: 'tira', rb_smoky_kale_crunch: 'kale', rb_konjak_sushi_crunch_bowl: 'sushi',
        rb_zucchini_turkey_burger_melt: 'burgerturkey', rb_zucchini_ribbon_beef_ragout: 'bolo', rb_cocoa_cottage_cheese_pudding: 'cocoaquark', rb_cottage_cheese_pancake_bites: 'apancakes', rb_garlic_yogurt_chicken_box: 'doenerbox', rb_shirataki_broth_bowl: 'konjac',
        /* the ideas of the cycle page */
        rb_hot_ginger_bone_broth: 'bonebroth', rb_nori_smash_burger_stack: 'norismash', rb_cabbage_egg_okonomiyaki: 'okonomi', rb_tandoori_lettuce_wrap_plate: 'tandoori', rb_jammy_egg_nori_bites: 'noriegg', rb_buffalo_chicken_lettuce_cups: 'buffalo', rb_cauliflower_nacho_smash_tray: 'caulinacho', rb_frischkaese_pepper_pizza_boats: 'pepperpizza', rb_shirataki_carbonara_pull: 'carbonara', rb_chia_cocoa_crunch_cups: 'chiacocoa', rb_cinnamon_baked_yogurt_custard: 'cinnyog'
    };
    const src = id => (HAVE.indexOf(id) >= 0 ? 'fy-img/' + id + '.webp' : '');
    const table = () => { const t = {}; Object.keys(OLD).forEach(k => { const s = src(OLD[k]); if (s) t[k] = s; }); return t; };
    return { HAVE, OLD, src, table };
});
