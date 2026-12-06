<script data-relocate="true">
	require(['Sonlong/CountryFlags/Chooser', 'WoltLabSuite/Core/Dom/Traverse', 'WoltLabSuite/Core/Dom/Util'],
		({ setup }, { childByTag }, { identify }) => {
			const countries = {unsafe:$field->getCountriesJSON()};

			setup(
				identify(childByTag(document.getElementById('{unsafe:$field->getPrefixedId()|encodeJS}Container'), 'DD')),
				'{unsafe:$field->getPrefixedId()|encodeJS}',
				'{if $field->getValue()}{unsafe:$field->getValue()|encodeJS}{/if}',
				countries,
				undefined,
				true,
				{if $field->isImmutable()}true{else}false{/if}
			);
		});
</script>
