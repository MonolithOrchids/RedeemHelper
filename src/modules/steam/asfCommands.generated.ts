export const ASF_COMMANDS_HTML = `<table role="table" class="hclonely">
<thead>
<tr>
<th>Command</th>
<th>Access</th>
<th>Description</th>
<th>Action</th></tr>
</thead>
<tbody>
<tr>
<td><code>2fa [Bots]</code></td>
<td><code>Master</code></td>
<td>Generates temporary <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication">2FA</a></strong> token for given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fa [Bots]">Use</button></td></tr>
<tr>
<td><code>2fafinalize [Bots] &lt;ActivationCode&gt;</code></td>
<td><code>Master</code></td>
<td>Finalizes process of assigning new <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication#creation">2FA</a></strong> credentials for given bot instances, using SMS/e-mail activation code.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fafinalize [Bots] &lt;ActivationCode&gt;">Use</button></td></tr>
<tr>
<td><code>2fafinalized [Bots] &lt;2FACodeFromApp&gt;</code></td>
<td><code>Master</code></td>
<td>Imports already-finalized <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication#creation">2FA</a></strong> credentials for given bot instances, using 2FA token for verification.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fafinalized [Bots] &lt;2FACodeFromApp&gt;">Use</button></td></tr>
<tr>
<td><code>2fafinalizedforce [Bots]</code></td>
<td><code>Master</code></td>
<td>Imports already-finalized <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication#creation">2FA</a></strong> credentials for given bot instances, skipping 2FA token verification.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fafinalizedforce [Bots]">Use</button></td></tr>
<tr>
<td><code>2fainit [Bots]</code></td>
<td><code>Master</code></td>
<td>Starts process of assigning new <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication#creation">2FA</a></strong> credentials for given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fainit [Bots]">Use</button></td></tr>
<tr>
<td><code>2fano [Bots]</code></td>
<td><code>Master</code></td>
<td>Denies all pending <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication">2FA</a></strong> confirmations for given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2fano [Bots]">Use</button></td></tr>
<tr>
<td><code>2faok [Bots]</code></td>
<td><code>Master</code></td>
<td>Accepts all pending <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Two-factor-authentication">2FA</a></strong> confirmations for given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="2faok [Bots]">Use</button></td></tr>
<tr>
<td><code>addlicense [Bots] &lt;Licenses&gt;</code></td>
<td><code>Operator</code></td>
<td>Activates given <code>licenses</code>, explained <strong><a href="#licenses">below</a></strong>, on given bot instances (free games only).</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="addlicense [Bots] &lt;Licenses&gt;">Use</button></td></tr>
<tr>
<td><code>balance [Bots]</code></td>
<td><code>Master</code></td>
<td>Shows wallet balance of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="balance [Bots]">Use</button></td></tr>
<tr>
<td><code>bgr [Bots]</code></td>
<td><code>Master</code></td>
<td>Prints information about <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Background-games-redeemer">BGR</a></strong> queue of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="bgr [Bots]">Use</button></td></tr>
<tr>
<td><code>bgrclear [Bots]</code></td>
<td><code>Master</code></td>
<td>Clears <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Background-games-redeemer">BGR</a></strong> queue of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="bgrclear [Bots]">Use</button></td></tr>
<tr>
<td><code>encrypt &lt;encryptionMethod&gt; &lt;stringToEncrypt&gt;</code></td>
<td><code>Owner</code></td>
<td>Encrypts the string using provided cryptographic method - further explained <strong><a href="#encrypt-command">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="encrypt &lt;encryptionMethod&gt; &lt;stringToEncrypt&gt;">Use</button></td></tr>
<tr>
<td><code>exit</code></td>
<td><code>Owner</code></td>
<td>Stops whole ASF process.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="exit">Use</button></td></tr>
<tr>
<td><code>farm [Bots]</code></td>
<td><code>Master</code></td>
<td>Restarts cards farming module for given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="farm [Bots]">Use</button></td></tr>
<tr>
<td><code>fb [Bots]</code></td>
<td><code>Master</code></td>
<td>Lists apps blacklisted from automatic farming of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fb [Bots]">Use</button></td></tr>
<tr>
<td><code>fbadd [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Adds given <code>appIDs</code> to apps blacklisted from automatic farming of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fbadd [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>fbrm [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Removes given <code>appIDs</code> (or <code>all</code>) from apps blacklisted from automatic farming of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fbrm [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>fq [Bots]</code></td>
<td><code>Master</code></td>
<td>Lists priority farming queue of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fq [Bots]">Use</button></td></tr>
<tr>
<td><code>fqadd [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Adds given <code>appIDs</code> to priority farming queue of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fqadd [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>fqrm [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Removes given <code>appIDs</code> (or <code>all</code>) from farming queue of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="fqrm [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>hash &lt;hashingMethod&gt; &lt;stringToHash&gt;</code></td>
<td><code>Owner</code></td>
<td>Generated a hash of the string using provided cryptographic method - further explained <strong><a href="#hash-command">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="hash &lt;hashingMethod&gt; &lt;stringToHash&gt;">Use</button></td></tr>
<tr>
<td><code>help</code></td>
<td><code>FamilySharing</code></td>
<td>Shows help (link to this page).</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="help">Use</button></td></tr>
<tr>
<td><code>input [Bots] &lt;Type&gt; &lt;Value&gt;</code></td>
<td><code>Master</code></td>
<td>Sets given input type to given value for given bot instances, works only in <code>Headless</code> mode - further explained <strong><a href="#input-command">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="input [Bots] &lt;Type&gt; &lt;Value&gt;">Use</button></td></tr>
<tr>
<td><code>inventory [Bots]</code></td>
<td><code>Operator</code></td>
<td>Shows inventory summary of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="inventory [Bots]">Use</button></td></tr>
<tr>
<td><code>level [Bots]</code></td>
<td><code>Master</code></td>
<td>Shows Steam account level of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="level [Bots]">Use</button></td></tr>
<tr>
<td><code>loot [Bots]</code></td>
<td><code>Master</code></td>
<td>Sends all <code>LootableTypes</code> Steam community items of given bot instances to <code>Master</code> user defined in their <code>SteamUserPermissions</code> (with lowest steamID if more than one).</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="loot [Bots]">Use</button></td></tr>
<tr>
<td><code>loot@ [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all <code>LootableTypes</code> Steam community items matching given <code>AppIDs</code> of given bot instances to <code>Master</code> user defined in their <code>SteamUserPermissions</code> (with lowest steamID if more than one). This is the opposite of <code>loot%</code>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="loot@ [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>loot% [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all <code>LootableTypes</code> Steam community items apart from given <code>AppIDs</code> of given bot instances to <code>Master</code> user defined in their <code>SteamUserPermissions</code> (with lowest steamID if more than one). This is the opposite of <code>loot@</code>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="loot% [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>loot^ [Bots] &lt;AppID&gt; &lt;ContextID&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all Steam items from given <code>AppID</code> in <code>ContextID</code> of given bot instances to <code>Master</code> user defined in their <code>SteamUserPermissions</code> (with lowest steamID if more than one).</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="loot^ [Bots] &lt;AppID&gt; &lt;ContextID&gt;">Use</button></td></tr>
<tr>
<td><code>loot&amp; [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;Rarities&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all Steam items from given <code>AppID</code> in <code>ContextID</code> matching given <strong><a href="#recognized-rarities"><code>Rarities</code></a></strong> of given bot instances to <code>Master</code> user defined in their <code>SteamUserPermissions</code> (with lowest steamID if more than one).</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="loot&amp; [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;Rarities&gt;">Use</button></td></tr>
<tr>
<td><code>mab [Bots]</code></td>
<td><code>Master</code></td>
<td>Lists apps blacklisted from automatic trading in <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/ItemsMatcherPlugin#matchactively"><code>MatchActively</code></a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="mab [Bots]">Use</button></td></tr>
<tr>
<td><code>mabadd [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Adds given <code>appIDs</code> to apps blacklisted from automatic trading in <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/ItemsMatcherPlugin#matchactively"><code>MatchActively</code></a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="mabadd [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>mabrm [Bots] &lt;AppIDs&gt;</code></td>
<td><code>Master</code></td>
<td>Removes given <code>appIDs</code> (or <code>all</code>) from apps blacklisted from automatic trading in <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/ItemsMatcherPlugin#matchactively"><code>MatchActively</code></a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="mabrm [Bots] &lt;AppIDs&gt;">Use</button></td></tr>
<tr>
<td><code>match [Bots]</code></td>
<td><code>Master</code></td>
<td>Special command for <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/ItemsMatcherPlugin#matchactively"><code>ItemsMatcherPlugin</code></a></strong> which triggers <code>MatchActively</code> routine immediately.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="match [Bots]">Use</button></td></tr>
<tr>
<td><code>nickname [Bots] &lt;Nickname&gt;</code></td>
<td><code>Master</code></td>
<td>Changes Steam nickname of given bot instances to given <code>nickname</code>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="nickname [Bots] &lt;Nickname&gt;">Use</button></td></tr>
<tr>
<td><code>owns [Bots] &lt;Games&gt;</code></td>
<td><code>Operator</code></td>
<td>Checks if given bot instances already own given <code>games</code>, explained <strong><a href="#owns-games">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="owns [Bots] &lt;Games&gt;">Use</button></td></tr>
<tr>
<td><code>pause [Bots]</code></td>
<td><code>Operator</code></td>
<td>Permanently pauses automatic cards farming module of given bot instances. ASF will not attempt to farm current account in this session, unless you manually <code>resume</code> it, or restart the process.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="pause [Bots]">Use</button></td></tr>
<tr>
<td><code>pause~ [Bots]</code></td>
<td><code>FamilySharing</code></td>
<td>Temporarily pauses automatic cards farming module of given bot instances. Farming will be automatically resumed on the next playing event, or bot disconnect. You can <code>resume</code> farming to unpause it.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="pause~ [Bots]">Use</button></td></tr>
<tr>
<td><code>pause&amp; [Bots] &lt;Seconds&gt;</code></td>
<td><code>Operator</code></td>
<td>Temporarily pauses automatic cards farming module of given bot instances for given amount of <code>seconds</code>. After delay, cards farming module is automatically resumed.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="pause&amp; [Bots] &lt;Seconds&gt;">Use</button></td></tr>
<tr>
<td><code>play [Bots] &lt;AppIDs,GameName&gt;</code></td>
<td><code>Master</code></td>
<td>Switches to manual farming - launches given <code>AppIDs</code> on given bot instances, optionally also with custom <code>GameName</code>. In order for this feature to work properly, your Steam account <strong>must</strong> own a valid license to all the <code>AppIDs</code> that you specify here, this includes F2P games as well. Use <code>reset</code> or <code>resume</code> for returning.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="play [Bots] &lt;AppIDs,GameName&gt;">Use</button></td></tr>
<tr>
<td><code>points [Bots]</code></td>
<td><code>Master</code></td>
<td>Displays number of points in <strong><a href="https://store.steampowered.com/points/shop" rel="nofollow">Steam points shop</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="points [Bots]">Use</button></td></tr>
<tr>
<td><code>privacy [Bots] &lt;Settings&gt;</code></td>
<td><code>Master</code></td>
<td>Changes <strong><a href="https://steamcommunity.com/my/edit/settings" rel="nofollow">Steam privacy settings</a></strong> of given bot instances, to appropriately selected options explained <strong><a href="#privacy-settings">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="privacy [Bots] &lt;Settings&gt;">Use</button></td></tr>
<tr>
<td><code>redeem [Bots] &lt;Keys&gt;</code></td>
<td><code>Operator</code></td>
<td>Redeems given cd-keys or wallet codes on given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="redeem [Bots] &lt;Keys&gt;">Use</button></td></tr>
<tr>
<td><code>redeem^ [Bots] &lt;Modes&gt; &lt;Keys&gt;</code></td>
<td><code>Operator</code></td>
<td>Redeems given cd-keys or wallet codes on given bot instances, using given <code>modes</code> explained <strong><a href="#redeem-modes">below</a></strong>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="redeem^ [Bots] &lt;Modes&gt; &lt;Keys&gt;">Use</button></td></tr>
<tr>
<td><code>redeempoints [Bots] &lt;DefinitionIDs&gt;</code></td>
<td><code>Operator</code></td>
<td>Redeems <strong><a href="https://store.steampowered.com/points/shop" rel="nofollow">Steam points</a></strong> for given assets on given bot instances. By default, only free items are allowed, append <code>!</code> character at the end of each <code>DefinitionID</code> that you want to redeem unconditionally, even if paid.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="redeempoints [Bots] &lt;DefinitionIDs&gt;">Use</button></td></tr>
<tr>
<td><code>reset [Bots]</code></td>
<td><code>Master</code></td>
<td>Resets the playing status back to original (previous) state, the command is used during manual farming with <code>play</code> command.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="reset [Bots]">Use</button></td></tr>
<tr>
<td><code>restart</code></td>
<td><code>Owner</code></td>
<td>Restarts ASF process.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="restart">Use</button></td></tr>
<tr>
<td><code>resume [Bots]</code></td>
<td><code>FamilySharing</code></td>
<td>Resumes automatic farming of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="resume [Bots]">Use</button></td></tr>
<tr>
<td><code>rmlicense [Bots] &lt;Licenses&gt;</code></td>
<td><code>Master</code></td>
<td>Removes given <code>licenses</code>, explained <strong><a href="#licenses">below</a></strong>, on given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="rmlicense [Bots] &lt;Licenses&gt;">Use</button></td></tr>
<tr>
<td><code>start [Bots]</code></td>
<td><code>Master</code></td>
<td>Starts given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="start [Bots]">Use</button></td></tr>
<tr>
<td><code>stats</code></td>
<td><code>Owner</code></td>
<td>Prints process statistics, such as managed memory usage.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="stats">Use</button></td></tr>
<tr>
<td><code>status [Bots]</code></td>
<td><code>FamilySharing</code></td>
<td>Prints status of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="status [Bots]">Use</button></td></tr>
<tr>
<td><code>std [Bots]</code></td>
<td><code>Master</code></td>
<td>Special command for <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/SteamTokenDumperPlugin"><code>SteamTokenDumperPlugin</code></a></strong> which triggers refresh of selected bots and submission of data immediately.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="std [Bots]">Use</button></td></tr>
<tr>
<td><code>stop [Bots]</code></td>
<td><code>Master</code></td>
<td>Stops given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="stop [Bots]">Use</button></td></tr>
<tr>
<td><code>tb [Bots]</code></td>
<td><code>Master</code></td>
<td>Lists blacklisted users from trading module of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="tb [Bots]">Use</button></td></tr>
<tr>
<td><code>tbadd [Bots] &lt;SteamIDs64&gt;</code></td>
<td><code>Master</code></td>
<td>Blacklists given <code>steamIDs</code> from trading module of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="tbadd [Bots] &lt;SteamIDs64&gt;">Use</button></td></tr>
<tr>
<td><code>tbrm [Bots] &lt;SteamIDs64&gt;</code></td>
<td><code>Master</code></td>
<td>Removes blacklist of given <code>steamIDs</code> (or <code>all</code>) from trading module of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="tbrm [Bots] &lt;SteamIDs64&gt;">Use</button></td></tr>
<tr>
<td><code>transfer [Bots] &lt;TargetBot&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all <code>TransferableTypes</code> Steam community items from given bot instances to target bot instance.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="transfer [Bots] &lt;TargetBot&gt;">Use</button></td></tr>
<tr>
<td><code>transfer@ [Bots] &lt;AppIDs&gt; &lt;TargetBot&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all <code>TransferableTypes</code> Steam community items matching given <code>AppIDs</code> from given bot instances to target bot instance. This is the opposite of <code>transfer%</code>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="transfer@ [Bots] &lt;AppIDs&gt; &lt;TargetBot&gt;">Use</button></td></tr>
<tr>
<td><code>transfer% [Bots] &lt;AppIDs&gt; &lt;TargetBot&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all <code>TransferableTypes</code> Steam community items apart from given <code>AppIDs</code> from given bot instances to target bot instance. This is the opposite of <code>transfer@</code>.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="transfer% [Bots] &lt;AppIDs&gt; &lt;TargetBot&gt;">Use</button></td></tr>
<tr>
<td><code>transfer^ [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;TargetBot&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all Steam items from given <code>AppID</code> in <code>ContextID</code> of given bot instances to target bot instance.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="transfer^ [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;TargetBot&gt;">Use</button></td></tr>
<tr>
<td><code>transfer&amp; [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;TargetBot&gt; &lt;Rarities&gt;</code></td>
<td><code>Master</code></td>
<td>Sends all Steam items from given <code>AppID</code> in <code>ContextID</code> matching given <strong><a href="#recognized-rarities"><code>Rarities</code></a></strong> of given bot instances to target bot instance.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="transfer&amp; [Bots] &lt;AppID&gt; &lt;ContextID&gt; &lt;TargetBot&gt; &lt;Rarities&gt;">Use</button></td></tr>
<tr>
<td><code>unpack [Bots]</code></td>
<td><code>Master</code></td>
<td>Unpacks all booster packs stored in the inventory of given bot instances.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="unpack [Bots]">Use</button></td></tr>
<tr>
<td><code>update [Channel]</code></td>
<td><code>Owner</code></td>
<td>Checks GitHub for new ASF release and updates to it if available. This is normally done automatically every <code>UpdatePeriod</code>. Optional <code>Channel</code> argument specifies the <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Configuration#updatechannel"><code>UpdateChannel</code></a></strong>, if not provided defaults to the one set in global config. <code>Channel</code> can end with <code>!</code> character, which will force update available on given channel - including a possibility of e.g. downgrading.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="update [Channel]">Use</button></td></tr>
<tr>
<td><code>updateplugins [Channel] [Plugins]</code></td>
<td><code>Owner</code></td>
<td>Updates selected plugins. Optional <code>Channel</code> property allows you to pick a different <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Configuration#updatechannel"><code>UpdateChannel</code></a></strong> for plugin updates, if they support multiple ones. <code>Channel</code> can end with <code>!</code> character, which will force update available on given channel - including a possibility of e.g. downgrading, although exact functionality depends on a particular plugin. When <code>Plugins</code> are not provided, then all plugins considered for automatic updates through <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Configuration#pluginsupdatelist"><code>PluginsUpdateList</code></a></strong> and <strong><a href="https://github.com/JustArchiNET/ArchiSteamFarm/wiki/Configuration#pluginsupdatemode"><code>PluginsUpdateMode</code></a></strong> are updated. If you want to update selected ones, especially those disabled from automatic updates by default, you need to provide <code>Channel</code> as well as <code>Plugins</code> you want to update, then ASF will proceed with updating them regardless of their automatic updates setting.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="updateplugins [Channel] [Plugins]">Use</button></td></tr>
<tr>
<td><code>version</code></td>
<td><code>FamilySharing</code></td>
<td>Prints version of ASF.</td>
<td><button type="button" class="rh-modal-button rh-asf-use" data-command="version">Use</button></td></tr>
</tbody>
</table>`;
