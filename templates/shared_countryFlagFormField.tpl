<noscript>
	<select name="{$field->getPrefixedId()}" id="{$field->getPrefixedId()}" {if $field->isImmutable()}
		disabled{/if}>
		{if !$field->isRequired()}
			<option>{lang}wcf.global.country.noSelection{/lang}</option>
		{/if}
		{foreach from=$field->getCountries() item='country'}
			<option value="{$country->getCountryCode()}">{$country->getCountryName()}</option>
		{/foreach}
	</select>
</noscript>

<script data-relocate="true">
	require(['Sonlong/CountryFlags/Chooser', 'WoltLabSuite/Core/Dom/Traverse', 'WoltLabSuite/Core/Dom/Util'],
		function({ setup }, { childByTag }, { identify }) {
			{jsphrase name='wcf.global.country.noSelection'}

			var countries = {unsafe:$field->getCountriesJSON()}

			setup(
				identify(childByTag(elById('{unsafe:$field->getPrefixedId()|encodeJS}Container'), 'DD')),
				'{unsafe:$field->getPrefixedId()|encodeJS}',
				'{if $field->getValue()}{unsafe:$field->getValue()|encodeJS}{/if}',
				countries,
				undefined,
				{if !$field->isRequired()}true{else}false{/if},
				{if $field->isImmutable()}true{else}false{/if}
			)
		});
</script>
