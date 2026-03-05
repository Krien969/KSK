export class PlayerJoinDatabase {
	public static PATH = "plugins/KSK/data/player_join";
	public static db: KVDatabase;

	public static init(){
		try{
			this.db = new KVDatabase(this.PATH);
			colorLog("green", "PlayerJoinDatabase类初始化完成");
		} catch (e){
			colorLog("red", `PlayerJoinDatabase类初始化失败: ${e}`);
		}
	}

	public static playerHasJoined(realName: string){
		const res = this.db.get(realName);
		return !!res;
	}

	public static recordPlayer(realName: string){
		this.db.set(realName, true);
	}

	public static clearDatabase(){ // DEBUG专用
		this.db.listKey().forEach(name => {
			this.db.delete(name);
		});
	}
}
